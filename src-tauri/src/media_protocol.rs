//! The `media` scheme: streams MP4 files to the webview like Tauri's asset protocol, but hides their
//! leftover `pssh` boxes. Some downloads carry thousands of these DRM headers although their picture
//! and sound are not encrypted, and the webview compares each one with all the previous ones when it
//! opens the file: half a minute for a long video. They are served as `free` boxes (ignored
//! padding) of the same size, so every offset stays valid and the file on disk is never touched.

use std::collections::HashMap;
use std::fs::File;
use std::io::{self, BufReader, Read, Seek, SeekFrom};
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::SystemTime;

use percent_encoding::percent_decode_str;
use tauri::http::{Request, Response, StatusCode, header};
use tauri::{AppHandle, Manager, Runtime, UriSchemeContext, UriSchemeResponder};

pub const SCHEME: &str = "media";

/// Most bytes sent per response; the webview asks for the rest as it needs it.
const MAX_CHUNK: u64 = 1024 * 1024;
/// Files whose box positions are remembered before starting over.
const MAX_CACHED_FILES: usize = 64;

const HEADER_LEN: u64 = 8;
const LARGE_HEADER_LEN: u64 = 16;
const PADDING_TYPE: &[u8; 4] = b"free";

type Offsets = Arc<Vec<u64>>;

struct CachedFile {
    len: u64,
    modified: Option<SystemTime>,
    offsets: Offsets,
}

/// Where each file's `pssh` box types are, so only its first request has to look for them.
#[derive(Default)]
pub struct MediaIndex(Mutex<HashMap<PathBuf, CachedFile>>);

impl MediaIndex {
    fn offsets(&self, path: &Path, file: &mut File, len: u64) -> Offsets {
        let modified = file.metadata().and_then(|m| m.modified()).ok();
        if let Some(cached) = self.0.lock().unwrap().get(path)
            && cached.len == len
            && cached.modified == modified
        {
            return cached.offsets.clone();
        }
        // A file that can't be parsed is served as it is.
        let offsets: Offsets = Arc::new(pssh_type_offsets(file, len).unwrap_or_default());
        let mut files = self.0.lock().unwrap();
        if files.len() >= MAX_CACHED_FILES {
            files.clear();
        }
        files.insert(path.to_path_buf(), CachedFile { len, modified, offsets: offsets.clone() });
        offsets
    }
}

pub fn handle<R: Runtime>(ctx: UriSchemeContext<'_, R>, request: Request<Vec<u8>>, responder: UriSchemeResponder) {
    let app = ctx.app_handle().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let response = respond(&app, &request).unwrap_or_else(|error| {
            let status = match error.kind() {
                io::ErrorKind::NotFound => StatusCode::NOT_FOUND,
                io::ErrorKind::PermissionDenied => StatusCode::FORBIDDEN,
                _ => StatusCode::INTERNAL_SERVER_ERROR,
            };
            empty(status)
        });
        responder.respond(with_cors(response, &page_origin(&app)));
    });
}

fn respond<R: Runtime>(app: &AppHandle<R>, request: &Request<Vec<u8>>) -> io::Result<Response<Vec<u8>>> {
    let encoded = request.uri().path().trim_start_matches('/');
    let path = PathBuf::from(percent_decode_str(encoded).decode_utf8_lossy().as_ref());
    let climbs = path.components().any(|c| c == Component::ParentDir);
    if climbs || !app.asset_protocol_scope().is_allowed(&path) {
        return Ok(empty(StatusCode::FORBIDDEN));
    }

    let mut file = File::open(&path)?;
    let len = file.metadata()?.len();
    let range = request.headers().get(header::RANGE).and_then(|v| v.to_str().ok()).unwrap_or("bytes=0-");
    let Some((start, end)) = parse_range(range, len) else {
        let mut response = empty(StatusCode::RANGE_NOT_SATISFIABLE);
        response.headers_mut().insert(header::CONTENT_RANGE, header_value(format!("bytes */{len}")));
        return Ok(response);
    };

    let offsets = app.state::<MediaIndex>().offsets(&path, &mut file, len);
    let body = read_hiding(&mut file, start, end, &offsets)?;

    let mut response = Response::new(body);
    *response.status_mut() = StatusCode::PARTIAL_CONTENT;
    let headers = response.headers_mut();
    headers.insert(header::CONTENT_TYPE, header_value(mime_type(&path).into()));
    headers.insert(header::ACCEPT_RANGES, header_value("bytes".into()));
    headers.insert(header::CONTENT_RANGE, header_value(format!("bytes {start}-{end}/{len}")));
    Ok(response)
}

fn empty(status: StatusCode) -> Response<Vec<u8>> {
    let mut response = Response::new(Vec::new());
    *response.status_mut() = status;
    response
}

fn header_value(value: String) -> header::HeaderValue {
    header::HeaderValue::from_str(&value).expect("header values are plain ASCII")
}

/// Thumbnails (canvas) and the voice filters (Web Audio) can only read media loaded with CORS.
fn with_cors(mut response: Response<Vec<u8>>, origin: &str) -> Response<Vec<u8>> {
    let headers = response.headers_mut();
    headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, header_value(origin.into()));
    headers.insert(header::ACCESS_CONTROL_EXPOSE_HEADERS, header_value("content-range".into()));
    response
}

/// Only the app's own page may read the media, not the html lessons of a course.
fn page_origin<R: Runtime>(app: &AppHandle<R>) -> String {
    match &app.config().build.dev_url {
        Some(url) if tauri::is_dev() => url.origin().ascii_serialization(),
        _ if cfg!(windows) => "http://tauri.localhost".into(),
        _ => "tauri://localhost".into(),
    }
}

fn mime_type(path: &Path) -> &'static str {
    let is_audio = path.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("m4a"));
    if is_audio { "audio/mp4" } else { "video/mp4" }
}

/// First and last byte to send for a single-range header, at most MAX_CHUNK apart; None if it
/// can't be satisfied.
fn parse_range(header: &str, len: u64) -> Option<(u64, u64)> {
    let (first, last) = header.strip_prefix("bytes=")?.split_once('-')?;
    let (start, end) = if first.is_empty() {
        (len.saturating_sub(last.parse().ok()?), len)
    } else {
        let end = if last.is_empty() { len } else { last.parse::<u64>().ok()?.saturating_add(1) };
        (first.parse().ok()?, end.min(len))
    };
    (start < end).then(|| (start, end.min(start + MAX_CHUNK) - 1))
}

/// Reads `start..=end` with the box types at `offsets` (sorted) replaced by padding.
fn read_hiding(file: &mut (impl Read + Seek), start: u64, end: u64, offsets: &[u64]) -> io::Result<Vec<u8>> {
    let mut body = vec![0; (end + 1 - start) as usize];
    file.seek(SeekFrom::Start(start))?;
    file.read_exact(&mut body)?;
    let type_len = PADDING_TYPE.len() as u64;
    let first = offsets.partition_point(|offset| offset + type_len <= start);
    for offset in offsets[first..].iter().take_while(|offset| **offset <= end) {
        // A type can be split between two responses.
        for (position, byte) in (*offset..).zip(PADDING_TYPE) {
            if (start..=end).contains(&position) {
                body[(position - start) as usize] = *byte;
            }
        }
    }
    Ok(body)
}

struct BoxHeader {
    kind: [u8; 4],
    header_len: u64,
    end: u64,
}

/// Reads the box header at `at`; None when there is no valid box before `limit`.
fn read_box(reader: &mut (impl Read + Seek), at: u64, limit: u64) -> io::Result<Option<BoxHeader>> {
    if at + HEADER_LEN > limit {
        return Ok(None);
    }
    let mut head = [0; 8];
    reader.read_exact(&mut head)?;
    let [a, b, c, d, kind @ ..] = head;
    let (header_len, size) = match u32::from_be_bytes([a, b, c, d]) {
        0 => (HEADER_LEN, limit - at),
        1 => {
            let mut large = [0; 8];
            reader.read_exact(&mut large)?;
            (LARGE_HEADER_LEN, u64::from_be_bytes(large))
        }
        size => (HEADER_LEN, u64::from(size)),
    };
    let end = at.checked_add(size).filter(|end| size >= header_len && *end <= limit);
    Ok(end.map(|end| BoxHeader { kind, header_len, end }))
}

/// Position of the type field of every `pssh` box directly inside `moov`, in file order.
fn pssh_type_offsets(file: impl Read + Seek, len: u64) -> io::Result<Vec<u64>> {
    let mut reader = BufReader::new(file);
    let mut offsets = Vec::new();
    let mut at = 0;
    let mut limit = len;
    reader.seek(SeekFrom::Start(0))?;
    while let Some(found) = read_box(&mut reader, at, limit)? {
        let content = at + found.header_len;
        if &found.kind == b"moov" {
            // Go through its children; nothing after it matters.
            limit = found.end;
            at = content;
            continue;
        }
        if &found.kind == b"pssh" {
            offsets.push(at + 4);
        }
        // Relative, so that small boxes are skipped inside the buffer.
        reader.seek_relative((found.end - content) as i64)?;
        at = found.end;
    }
    Ok(offsets)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    fn boxed(kind: &[u8; 4], content: &[u8]) -> Vec<u8> {
        let size = (HEADER_LEN as usize + content.len()) as u32;
        [&size.to_be_bytes()[..], kind, content].concat()
    }

    /// The media bytes also spell "pssh": they must never change.
    fn sample() -> Vec<u8> {
        let moov = [boxed(b"trak", b"pssh"), boxed(b"pssh", b"one"), boxed(b"pssh", b"two")].concat();
        [boxed(b"ftyp", b"isom"), boxed(b"mdat", b"a pssh b"), boxed(b"moov", &moov)].concat()
    }

    fn hidden() -> Vec<u8> {
        let moov = [boxed(b"trak", b"pssh"), boxed(b"free", b"one"), boxed(b"free", b"two")].concat();
        [boxed(b"ftyp", b"isom"), boxed(b"mdat", b"a pssh b"), boxed(b"moov", &moov)].concat()
    }

    #[test]
    fn hides_only_the_pssh_boxes_whatever_the_response_size() {
        let bytes = sample();
        let offsets = pssh_type_offsets(Cursor::new(&bytes), bytes.len() as u64).unwrap();
        assert_eq!(offsets.len(), 2);
        for size in 1..=bytes.len() {
            let mut served = Vec::new();
            for start in (0..bytes.len()).step_by(size) {
                let end = (start + size).min(bytes.len()) - 1;
                served.extend(read_hiding(&mut Cursor::new(&bytes), start as u64, end as u64, &offsets).unwrap());
            }
            assert_eq!(served, hidden(), "responses of {size} bytes");
        }
    }

    #[test]
    fn reads_64_bit_box_sizes() {
        let mdat = [&1u32.to_be_bytes()[..], b"mdat", &20u64.to_be_bytes(), b"data"].concat();
        let bytes = [mdat, boxed(b"moov", &boxed(b"pssh", b""))].concat();
        assert_eq!(pssh_type_offsets(Cursor::new(&bytes), bytes.len() as u64).unwrap(), vec![32]);
    }

    #[test]
    fn broken_files_are_left_alone() {
        for bytes in [&b""[..], b"abc", b"\x00\x00\x00\x02moov", b"\xff\xff\xff\xffmoov1234"] {
            assert!(pssh_type_offsets(Cursor::new(bytes), bytes.len() as u64).unwrap().is_empty());
        }
    }

    #[test]
    fn ranges() {
        assert_eq!(parse_range("bytes=0-", 10), Some((0, 9)));
        assert_eq!(parse_range("bytes=2-5", 10), Some((2, 5)));
        assert_eq!(parse_range("bytes=2-50", 10), Some((2, 9)));
        assert_eq!(parse_range("bytes=-3", 10), Some((7, 9)));
        assert_eq!(parse_range("bytes=5-", MAX_CHUNK * 3), Some((5, MAX_CHUNK + 4)));
        for invalid in ["bytes=10-", "bytes=5-2", "bytes=-0", "bytes=-", "items=0-1", "bytes=0-1,4-5"] {
            assert_eq!(parse_range(invalid, 10), None, "{invalid}");
        }
        assert_eq!(parse_range("bytes=0-", 0), None);
    }
}
