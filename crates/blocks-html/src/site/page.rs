use serde::Serialize;
use serde_json::{Map, Value};

use super::kind::{block, viewers};
use super::write::{esc, W};
use blocks_core::theme::{css, PerMode, Scheme, Style};
use blocks_core::Built;

/// What a page's head says: its title, description, canonical URL, preview image, tab icon and language.
pub struct Head<'a> {
    pub title: &'a str,
    pub description: &'a str,
    pub canonical: &'a str,
    pub image: Option<&'a str>,
    pub icon: Option<&'a str>,
    pub lang: &'a str,
}

/// Where the live renderer and the stream are (empty: none), the looks its switcher and look sheet offer by name, and the sync point the screen was drawn at.
pub struct Live<'a> {
    pub js: &'a str,
    pub stream: &'a str,
    pub looks: &'a [(&'a str, &'a Look)],
    pub drawn: Option<Drawn<'a>>,
}

/// The stream's epoch and the key's rev a page's screen was drawn at, and the CSS that screen needs inlined (empty: none): the stream opens holding it, and the module loads after the first frame, with the stylesheets when the CSS is inlined.
pub struct Drawn<'a> {
    pub epoch: &'a str,
    pub rev: u64,
    pub critical: &'a str,
}

/// The schemes for both modes and the style a page wears, as CSS variables in its head.
#[derive(Serialize)]
pub struct Look {
    #[serde(flatten)]
    pub schemes: PerMode<Scheme>,
    pub style: Style,
}

/// A page's settings: its head, look, the app's stylesheets, where a form posts, and the live renderer.
pub struct Site<'a> {
    pub head: Head<'a>,
    pub look: &'a Look,
    pub css: &'a [&'a str],
    pub action: &'a str,
    pub live: Option<Live<'a>>,
}

/// A built screen as a whole HTML document that reads, links and posts with no JS.
pub fn page(screen: &Built, site: &Site<'_>) -> String {
    let h = &site.head;
    let mut w = W::new(screen.value(), site.action);
    w.thai = h.lang.starts_with("th");
    block(&mut w, screen.value());
    viewers(&mut w);
    let mut out = format!(
        "<!doctype html><html lang=\"{}\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>{}</title>",
        esc(h.lang),
        esc(h.title)
    );
    let mut meta = |k: &str, n: &str, v: &str| out.push_str(&format!("<meta {k}=\"{n}\" content=\"{}\">", esc(v)));
    meta("name", "description", h.description);
    meta("property", "og:title", h.title);
    meta("property", "og:description", h.description);
    meta("property", "og:url", h.canonical);
    if let Some(i) = h.image {
        meta("property", "og:image", i);
    }
    let card = if h.image.is_some() {
        "summary_large_image"
    } else {
        "summary"
    };
    meta("name", "twitter:card", card);
    out.push_str(&format!("<link rel=\"canonical\" href=\"{}\">", esc(h.canonical)));
    out.push_str(&icon(h.icon));
    out.push_str(&style(site));
    out.push_str(&format!("</head><body><main>{}</main>{}", w.out, w.forms));
    if let Some(l) = &site.live {
        out.push_str(&live(screen, site, l));
    }
    out + "</body></html>"
}

fn live(screen: &Built, site: &Site<'_>, l: &Live<'_>) -> String {
    let json = serde_json::to_string(screen.value())
        .unwrap_or_default()
        .replace('<', "\\u003c");
    let looks: Map<String, Value> = l
        .looks
        .iter()
        .map(|(n, s)| ((*n).to_string(), serde_json::to_value(s).unwrap_or_default()))
        .collect();
    let (drawn, module) = l.drawn.as_ref().map_or_else(
        || (String::new(), format!("<script type=\"module\" src=\"{}\"></script>", esc(l.js))),
        |d| {
            let js = serde_json::to_string(l.js).unwrap_or_default().replace('<', "\\u003c");
            let load = format!("import(new URL({js}, document.baseURI).href)");
            let load = if d.critical.is_empty() {
                load
            } else {
                let hrefs = serde_json::to_string(site.css).unwrap_or_default().replace('<', "\\u003c");
                format!("{{ for (const href of {hrefs}) document.head.append(Object.assign(document.createElement(\"link\"), {{ rel: \"stylesheet\", href }})); {load}; }}")
            };
            (
                format!(" data-epoch=\"{}\" data-rev=\"{}\"", esc(d.epoch), d.rev),
                format!("<script type=\"module\">requestAnimationFrame(() => {load})</script>"),
            )
        },
    );
    format!(
        "<script type=\"application/vnd.blocks+json\" id=\"blocks-screen\" data-stream=\"{}\"{drawn} data-action=\"{}\" data-looks=\"{}\">{json}</script>{module}",
        esc(l.stream),
        esc(site.action),
        esc(&Value::Object(looks).to_string()),
    )
}

fn icon(icon: Option<&str>) -> String {
    let Some(i) = icon else {
        return String::new();
    };
    let png = std::path::Path::new(i)
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("png"));
    let touch = if png {
        format!("<link rel=\"apple-touch-icon\" href=\"{}\">", esc(i))
    } else {
        String::new()
    };
    format!("<link rel=\"icon\" href=\"{}\">{touch}", esc(i))
}

fn style(site: &Site<'_>) -> String {
    let critical = site
        .live
        .as_ref()
        .and_then(|l| l.drawn.as_ref())
        .map_or("", |d| d.critical);
    let links: String = site
        .css
        .iter()
        .map(|href| format!("<link rel=\"stylesheet\" href=\"{}\">", esc(href)))
        .collect();
    let links = if critical.is_empty() {
        links
    } else {
        format!("<noscript>{links}</noscript>")
    };
    format!(
        "<style>{}{}</style>{links}",
        css(&site.look.schemes, &site.look.style).replace('<', "\\3c "),
        critical.replace('<', "\\3c ")
    )
}

/// One built block as the elements `page` writes for it, then the forms its actions post.
pub fn fragment(b: &Built, action: &str) -> String {
    let mut w = W::new(b.value(), action);
    block(&mut w, b.value());
    viewers(&mut w);
    w.out + &w.forms
}
