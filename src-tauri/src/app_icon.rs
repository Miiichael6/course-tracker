//! The icon Windows shows for a program, ready to use as an image in the interface.

use std::path::Path;

/// As a PNG data URL; None when the program has no icon that can be read.
#[cfg(windows)]
pub fn data_url(program: &Path) -> Option<String> {
    use base64::Engine;
    let image = windows_icon::read(icon_source(program))?;
    let png = to_png(&image)?;
    Some(format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(png)))
}

#[cfg(not(windows))]
pub fn data_url(_program: &Path) -> Option<String> {
    None
}

/// Windows Terminal's `wt.exe` is an alias with a generic icon: its own is in the installed app.
#[cfg(windows)]
fn icon_source(program: &Path) -> &Path {
    let is_terminal = program.file_name().is_some_and(|name| name.eq_ignore_ascii_case("wt.exe"));
    if is_terminal { Path::new(r"shell:AppsFolder\Microsoft.WindowsTerminal_8wekyb3d8bbwe!App") } else { program }
}

#[cfg(windows)]
struct Image {
    width: u32,
    height: u32,
    rgba: Vec<u8>,
}

#[cfg(windows)]
fn to_png(image: &Image) -> Option<Vec<u8>> {
    let mut bytes = Vec::new();
    let mut encoder = png::Encoder::new(&mut bytes, image.width, image.height);
    encoder.set_color(png::ColorType::Rgba);
    encoder.set_depth(png::BitDepth::Eight);
    let mut writer = encoder.write_header().ok()?;
    writer.write_image_data(&image.rgba).ok()?;
    writer.finish().ok()?;
    Some(bytes)
}

#[cfg(windows)]
mod windows_icon {
    use std::ffi::c_void;
    use std::os::windows::ffi::OsStrExt;
    use std::path::Path;

    use windows::Win32::Graphics::Gdi::{
        BI_RGB, BITMAP, BITMAPINFO, BITMAPINFOHEADER, DIB_RGB_COLORS, DeleteObject, GetDC, GetDIBits, GetObjectW,
        HBITMAP, ReleaseDC,
    };
    use windows::Win32::Storage::FileSystem::FILE_FLAGS_AND_ATTRIBUTES;
    use windows::Win32::System::Com::{COINIT_APARTMENTTHREADED, CoInitializeEx, CoTaskMemFree, CoUninitialize};
    use windows::Win32::UI::Shell::Common::ITEMIDLIST;
    use windows::Win32::UI::Shell::{
        SHFILEINFOW, SHGFI_ICON, SHGFI_LARGEICON, SHGFI_PIDL, SHGetFileInfoW, SHParseDisplayName,
    };
    use windows::Win32::UI::WindowsAndMessaging::{DestroyIcon, GetIconInfo, HICON, ICONINFO};
    use windows::core::PCWSTR;

    use super::Image;

    /// `source` is a file or a `shell:` name.
    pub fn read(source: &Path) -> Option<Image> {
        let name: Vec<u16> = source.as_os_str().encode_wide().chain([0]).collect();
        // SAFETY: `name` ends in zero and outlives the call, and COM is only closed when this call opened it.
        unsafe {
            let com = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
            let mut item: *mut ITEMIDLIST = std::ptr::null_mut();
            let found = SHParseDisplayName(PCWSTR(name.as_ptr()), None, &mut item, 0, None);
            let image = if found.is_ok() { item_icon(item) } else { None };
            CoTaskMemFree(Some(item as *const c_void));
            if com.is_ok() {
                CoUninitialize();
            }
            image
        }
    }

    /// SAFETY: `item` must be a valid shell item.
    unsafe fn item_icon(item: *const ITEMIDLIST) -> Option<Image> {
        let mut info = SHFILEINFOW::default();
        // SAFETY: with SHGFI_PIDL the first argument is the item, `info` is as big as stated, and the icon
        // is destroyed once read.
        unsafe {
            let found = SHGetFileInfoW(
                PCWSTR(item as *const u16),
                FILE_FLAGS_AND_ATTRIBUTES(0),
                Some(&mut info),
                size_of::<SHFILEINFOW>() as u32,
                SHGFI_PIDL | SHGFI_ICON | SHGFI_LARGEICON,
            );
            if found == 0 || info.hIcon.is_invalid() {
                return None;
            }
            let image = icon_pixels(info.hIcon);
            let _ = DestroyIcon(info.hIcon);
            image
        }
    }

    /// SAFETY: `icon` must be a valid icon.
    unsafe fn icon_pixels(icon: HICON) -> Option<Image> {
        let mut info = ICONINFO::default();
        // SAFETY: the bitmaps that GetIconInfo creates belong to us, so they are deleted after reading them.
        unsafe {
            GetIconInfo(icon, &mut info).ok()?;
            let image = bitmap_pixels(info.hbmColor);
            for bitmap in [info.hbmColor, info.hbmMask] {
                if !bitmap.is_invalid() {
                    let _ = DeleteObject(bitmap.into());
                }
            }
            image
        }
    }

    /// SAFETY: `bitmap` must be null or a valid bitmap.
    unsafe fn bitmap_pixels(bitmap: HBITMAP) -> Option<Image> {
        // Only black and white icons come without a color bitmap.
        if bitmap.is_invalid() {
            return None;
        }
        let mut size = BITMAP::default();
        // SAFETY: `size` and `pixels` have the sizes given to each call.
        let mut pixels = unsafe {
            if GetObjectW(bitmap.into(), size_of::<BITMAP>() as i32, Some(&mut size as *mut _ as *mut c_void)) == 0 {
                return None;
            }
            let mut layout = BITMAPINFO {
                bmiHeader: BITMAPINFOHEADER {
                    biSize: size_of::<BITMAPINFOHEADER>() as u32,
                    biWidth: size.bmWidth,
                    // Negative: rows from top to bottom, as in a PNG.
                    biHeight: -size.bmHeight,
                    biPlanes: 1,
                    biBitCount: 32,
                    biCompression: BI_RGB.0,
                    ..Default::default()
                },
                ..Default::default()
            };
            let mut pixels = vec![0u8; size.bmWidth as usize * size.bmHeight as usize * 4];
            let screen = GetDC(None);
            let rows = GetDIBits(
                screen,
                bitmap,
                0,
                size.bmHeight as u32,
                Some(pixels.as_mut_ptr() as *mut c_void),
                &mut layout,
                DIB_RGB_COLORS,
            );
            ReleaseDC(None, screen);
            if rows == 0 {
                return None;
            }
            pixels
        };

        // Old icons have no transparency of their own and would come out invisible.
        let opaque = pixels.chunks_exact(4).all(|pixel| pixel[3] == 0);
        for pixel in pixels.chunks_exact_mut(4) {
            pixel.swap(0, 2);
            if opaque {
                pixel[3] = 255;
            }
        }
        Some(Image { width: size.bmWidth as u32, height: size.bmHeight as u32, rgba: pixels })
    }
}

#[cfg(all(test, windows))]
mod tests {
    use super::*;

    #[test]
    fn reads_the_icon_of_a_program() {
        let system = std::env::var("SystemRoot").unwrap();
        let program = Path::new(&system).join(r"System32\WindowsPowerShell\v1.0\powershell.exe");
        let image = windows_icon::read(&program).unwrap();
        assert!(image.width >= 32 && image.height >= 32);
        assert!(image.rgba.chunks_exact(4).any(|pixel| pixel[3] > 0));
        assert!(data_url(&program).unwrap().starts_with("data:image/png;base64,iVBOR"));
    }

    #[test]
    fn a_missing_program_has_no_icon() {
        assert_eq!(data_url(Path::new(r"C:\no\existe.exe")), None);
    }
}
