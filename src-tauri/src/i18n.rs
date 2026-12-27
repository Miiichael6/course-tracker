//! The texts Rust shows (tray, reminder, errors), from the same dictionaries as the interface:
//! `src/i18n/locales/*.json`. Texts are written in Spanish in the code, and `npm run i18n` collects
//! the ones passed to `t` and `tn` when called with the module's name.

use std::collections::HashMap;
use std::sync::{LazyLock, RwLock};

use serde::Deserialize;

/// Every dictionary, as listed in `src/i18n/languages.ts`.
const LOCALES: [(&str, &str); 8] = [
    ("es", include_str!("../../src/i18n/locales/es.json")),
    ("en", include_str!("../../src/i18n/locales/en.json")),
    ("pt-BR", include_str!("../../src/i18n/locales/pt-BR.json")),
    ("fr", include_str!("../../src/i18n/locales/fr.json")),
    ("it", include_str!("../../src/i18n/locales/it.json")),
    ("ru", include_str!("../../src/i18n/locales/ru.json")),
    ("id", include_str!("../../src/i18n/locales/id.json")),
    ("vi", include_str!("../../src/i18n/locales/vi.json")),
];
const SOURCE_LANGUAGE: &str = "es";

type Params<'a> = &'a [(&'a str, &'a str)];

#[derive(Deserialize)]
#[serde(untagged)]
enum Message {
    Text(String),
    /// By plural category: "one", "few", "many", "other".
    Plural(HashMap<String, String>),
}

struct Dictionary {
    language: &'static str,
    messages: HashMap<String, Message>,
}

static CURRENT: LazyLock<RwLock<Dictionary>> =
    LazyLock::new(|| RwLock::new(Dictionary::load(SOURCE_LANGUAGE).expect("the source language has a dictionary")));

impl Dictionary {
    fn load(code: &str) -> Option<Self> {
        let (language, json) = LOCALES.into_iter().find(|(language, _)| *language == code)?;
        Some(Self { language, messages: serde_json::from_str(json).ok()? })
    }

    /// Texts missing from the dictionary show in Spanish, the language they are written in.
    fn t(&self, key: &str, params: Params) -> String {
        match self.messages.get(key) {
            Some(Message::Text(text)) if !text.is_empty() => fill(text, params),
            _ => fill(key, params),
        }
    }

    fn tn(&self, key: &str, n: u32) -> String {
        let form = match self.messages.get(key) {
            Some(Message::Plural(forms)) => {
                forms.get(plural_category(self.language, n)).or_else(|| forms.get("other")).filter(|form| !form.is_empty())
            }
            _ => None,
        };
        fill(form.map_or(key, String::as_str), &[("n", &n.to_string())])
    }
}

fn fill(text: &str, params: Params) -> String {
    params.iter().fold(text.to_string(), |filled, (name, value)| filled.replace(&format!("{{{name}}}"), value))
}

/// The CLDR plural category of a whole number, as `Intl.PluralRules` gives it to the interface.
fn plural_category(language: &str, n: u32) -> &'static str {
    match language {
        "id" | "vi" => "other",
        "ru" => match (n % 10, n % 100) {
            (1, tens) if tens != 11 => "one",
            (2..=4, tens) if !(12..=14).contains(&tens) => "few",
            _ => "many",
        },
        "fr" | "pt-BR" if n <= 1 => "one",
        _ if n == 1 => "one",
        _ => "other",
    }
}

/// Changes the language of every text from now on.
pub fn set_language(code: &str) -> Result<(), String> {
    let dictionary = Dictionary::load(code).ok_or_else(|| format!("Unknown language: {code}"))?;
    *CURRENT.write().unwrap() = dictionary;
    Ok(())
}

/// The text in the current language, with each "{name}" replaced by its param.
pub fn t(key: &str, params: Params) -> String {
    CURRENT.read().unwrap().t(key, params)
}

/// The text in the form its number asks for, with the number as "{n}".
pub fn tn(key: &str, n: u32) -> String {
    CURRENT.read().unwrap().tn(key, n)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_dictionary_is_listed_and_loads() {
        let files = std::fs::read_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../src/i18n/locales")).unwrap().count();
        assert_eq!(files, LOCALES.len());
        for (language, _) in LOCALES {
            assert!(Dictionary::load(language).is_some(), "{language}");
        }
    }

    #[test]
    fn translates_and_fills_the_params() {
        let english = Dictionary::load("en").unwrap();
        assert_eq!(english.t("Salir", &[]), "Quit");
        assert_eq!(english.t("No es una carpeta: {path}", &[("path", "C:/x")]), "Not a folder: C:/x");
        assert_eq!(english.t("Texto sin traducir", &[]), "Texto sin traducir");
    }

    #[test]
    fn picks_the_plural_form() {
        let categories = |language: &str, numbers: [u32; 5]| numbers.map(|n| plural_category(language, n));
        assert_eq!(categories("es", [0, 1, 2, 5, 21]), ["other", "one", "other", "other", "other"]);
        assert_eq!(categories("fr", [0, 1, 2, 5, 21]), ["one", "one", "other", "other", "other"]);
        assert_eq!(categories("ru", [1, 3, 5, 11, 21]), ["one", "few", "many", "many", "one"]);
        assert_eq!(categories("vi", [0, 1, 2, 5, 21]), ["other"; 5]);
        assert_eq!(Dictionary::load("es").unwrap().tn("Llevas {n} días seguidos 🔥", 1), "Llevas 1 día de racha 🔥");
    }

    #[test]
    fn rejects_an_unknown_language() {
        assert!(set_language("xx").is_err());
    }
}
