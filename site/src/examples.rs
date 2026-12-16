use std::fs;
use std::path::Path;

use blocks_core::theme::{Mode, PerMode, Scheme, Style};
use blocks_core::{Block, Button, ButtonStyle, List, Media, Part, Tap, Text};
use blocks_html::site::Look;
use serde_json::Value;

use crate::pages::SWATCHES;
use crate::ui::{b, heading, link_row, page, section, span, text, Page, REPO};

/// One scheme file in `examples/schemes/`: its file stem and the scheme it holds.
pub struct Sample {
    pub name: String,
    pub scheme: Scheme,
}

/// One state sprite of a pack: its state, its drawn size and the SVG cut from the pack's sheet.
pub struct Sprite {
    pub state: String,
    pub width: u32,
    pub height: u32,
    pub svg: String,
}

/// One pack folder in `examples/packs/`: its name, its theme, its state sprites and its design folder.
pub struct Pack {
    pub name: String,
    pub theme: Value,
    pub sprites: Vec<Sprite>,
    pub design: Option<String>,
}

fn names(dir: &Path) -> Result<Vec<String>, String> {
    let mut all: Vec<String> = fs::read_dir(dir)
        .map_err(|e| format!("{}: {e}", dir.display()))?
        .filter_map(Result::ok)
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| !n.starts_with('.'))
        .collect();
    all.sort();
    Ok(all)
}

/// Every scheme in `examples/schemes/`, by file name.
pub fn schemes(root: &Path) -> Result<Vec<Sample>, String> {
    let dir = root.join("examples/schemes");
    names(&dir)?
        .into_iter()
        .filter_map(|f| f.strip_suffix(".json").map(str::to_string))
        .map(|name| {
            let raw = fs::read_to_string(dir.join(format!("{name}.json"))).map_err(|e| format!("{name}: {e}"))?;
            let scheme = serde_json::from_str(&raw).map_err(|e| format!("{name}: {e}"))?;
            Ok(Sample { name, scheme })
        })
        .collect()
}

fn attr<'a>(tag: &'a str, key: &str) -> Option<&'a str> {
    let at = tag.find(&format!(" {key}=\""))? + key.len() + 3;
    let rest = tag.get(at..)?;
    rest.get(..rest.find('"')?)
}

fn styles(sheet: &str) -> String {
    let mut out = String::new();
    let mut rest = sheet;
    while let Some(at) = rest.find("<style") {
        let Some(end) = rest.get(at..).and_then(|r| r.find("</style>")) else {
            break;
        };
        let to = at + end + "</style>".len();
        out.push_str(rest.get(at..to).unwrap_or_default());
        rest = rest.get(to..).unwrap_or_default();
    }
    out
}

fn sprites(sheet: &str) -> Vec<Sprite> {
    let styles = styles(sheet);
    let mut out = Vec::new();
    let mut rest = sheet;
    while let Some(at) = rest.find("<symbol") {
        let tail = rest.get(at..).unwrap_or_default();
        let (Some(open), Some(close)) = (tail.find('>'), tail.find("</symbol>")) else {
            break;
        };
        let tag = tail.get(..open).unwrap_or_default();
        let inner = tail.get(open + 1..close).unwrap_or_default();
        let state = attr(tag, "id").map(|id| id.trim_start_matches("s-"));
        let view = attr(tag, "viewBox");
        let size: Vec<u32> = view
            .unwrap_or_default()
            .split_whitespace()
            .skip(2)
            .filter_map(|n| n.parse().ok())
            .collect();
        if let (Some(state), Some(view), [width, height]) = (state, view, size.as_slice()) {
            if !state.starts_with("scene-") && !state.starts_with("sign-") {
                out.push(Sprite {
                    state: state.to_string(),
                    width: *width,
                    height: *height,
                    svg: format!("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"{view}\" shape-rendering=\"crispEdges\">{styles}{inner}</svg>"),
                });
            }
        }
        rest = tail.get(close + "</symbol>".len()..).unwrap_or_default();
    }
    out
}

/// Every pack in `examples/packs/`, its state sprites cut from `sprites.svg`, and the `examples/design/` folder named for it.
pub fn packs(root: &Path) -> Result<Vec<Pack>, String> {
    let dir = root.join("examples/packs");
    let designs = names(&root.join("examples/design"))?;
    names(&dir)?
        .into_iter()
        .filter(|n| dir.join(n).is_dir())
        .map(|name| {
            let read = |f: &str| fs::read_to_string(dir.join(&name).join(f)).map_err(|e| format!("{name}/{f}: {e}"));
            let theme = serde_json::from_str(&read("theme.json")?).map_err(|e| format!("{name}: {e}"))?;
            let design = designs
                .iter()
                .find(|d| **d == name || d.starts_with(&format!("{name}-")))
                .filter(|d| root.join("examples/design").join(d).is_dir())
                .cloned();
            Ok(Pack {
                sprites: sprites(&read("sprites.svg")?),
                theme,
                design,
                name,
            })
        })
        .collect()
}

/// Writes each pack's state sprites to `media/examples/<pack>/<state>.svg`.
pub fn media(out: &Path, packs: &[Pack]) -> Result<(), String> {
    for p in packs {
        let dir = out.join("media/examples").join(&p.name);
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        for s in &p.sprites {
            fs::write(dir.join(format!("{}.svg", s.state)), &s.svg).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// Copies the web bundle and the site's own media into `out`.
pub fn assets(root: &Path, out: &Path) -> std::io::Result<()> {
    for f in [
        "blocks.js",
        "blocks.css",
        "play.js",
        "hero.js",
        "import.js",
        "InterVariable.woff2",
    ] {
        fs::copy(root.join("web/dist").join(f), out.join(f))?;
    }
    for f in fs::read_dir(root.join("site/media"))? {
        let f = f?;
        fs::copy(f.path(), out.join("media").join(f.file_name()))?;
    }
    Ok(())
}

fn worn(s: &Sample) -> String {
    format!("sc-{}", s.name)
}

/// Each sample as a look this page alone offers, named by its card: its scheme on both sides and `style`.
pub fn looks(samples: &[Sample], style: &Style) -> Vec<(String, Look)> {
    samples
        .iter()
        .map(|s| {
            let look = Look {
                schemes: PerMode {
                    light: s.scheme.clone(),
                    dark: s.scheme.clone(),
                },
                style: style.clone(),
            };
            (worn(s), look)
        })
        .collect()
}

fn button(id: &str, label: &str, sheet: &str, style: ButtonStyle) -> Block {
    let tap = Tap {
        sheet: Some(sheet.into()),
        ..Tap::default()
    };
    b!(Button(Button::new(label).id(id).style(style).tap(tap)))
}

fn card(s: &Sample) -> Block {
    let mode = match s.scheme.mode {
        Mode::Light => "light",
        Mode::Dark => "dark",
    };
    let id = worn(s);
    let strip = Part::List {
        ordered: false,
        items: SWATCHES.iter().map(|t| vec![span(t)]).collect(),
        depth: None,
        start: None,
    };
    let label = s.scheme.label.split(" (").next().unwrap_or(&s.scheme.label);
    section(
        &id,
        label,
        vec![
            text(&format!("{id}-is"), &format!("`{}.json` · {mode}", s.name)),
            b!(Text(Text::new().parts(vec![strip]).id(format!("strip-{id}")))),
            button(
                &format!("wear-{}", s.name),
                "wear it",
                &format!("wear:{id}"),
                ButtonStyle::Primary,
            ),
            button(
                &format!("off-{}", s.name),
                "take it off",
                "look:back",
                ButtonStyle::Plain,
            ),
        ],
    )
}

fn title(id: &str, words: &str) -> Block {
    b!(Text(Text::new().parts(vec![heading(words)]).id(id)))
}

fn word(theme: &Value, state: &str) -> Option<String> {
    let key = match state {
        "edit" | "read" | "run" => "working",
        "empty" => "empty-threads",
        s => s,
    };
    theme.get("words")?.get(key)?.as_str().map(str::to_string)
}

fn shot(p: &Pack, s: &Sprite, label: &str) -> Block {
    let said = word(&p.theme, &s.state);
    let alt = said.as_ref().map_or_else(
        || format!("{label}: {}", s.state),
        |w| format!("{label}: {}, {w}", s.state),
    );
    let src = format!("media/examples/{}/{}.svg", p.name, s.state);
    let m = Media::new(src, alt, s.width, s.height)
        .id(format!("pk-{}-s-{}", p.name, s.state))
        .caption(said.unwrap_or_else(|| s.state.clone()));
    b!(Media(m))
}

fn links(p: &Pack) -> Vec<Block> {
    let mut links = vec![link_row(
        &format!("pk-{}-files", p.name),
        "pack files",
        "theme.json, sprites.svg, scene.svg, icon.png",
        &format!("examples/packs/{}", p.name),
        &format!("{REPO}/tree/main/examples/packs/{}", p.name),
    )];
    if let Some(d) = &p.design {
        links.push(link_row(
            &format!("pk-{}-design", p.name),
            "design script",
            "the art, the scripts and the decisions it was made with",
            &format!("examples/design/{d}"),
            &format!("{REPO}/tree/main/examples/design/{d}"),
        ));
    }
    links
}

fn pack(p: &Pack) -> Block {
    let label = p.theme.get("label").and_then(Value::as_str).unwrap_or(&p.name);
    let pair = |m: &str| {
        p.theme
            .get("scheme")
            .and_then(|s| s.get(m))
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string()
    };
    let words: Vec<String> = p
        .sprites
        .iter()
        .map(|s| {
            word(&p.theme, &s.state).map_or_else(|| format!("**{}**", s.state), |w| format!("**{}** {w}", s.state))
        })
        .collect();
    let shots = p.sprites.iter().map(|s| shot(p, s, label));
    let head = vec![
        text(
            &format!("pk-{}-is", p.name),
            &format!(
                "Wears `{}` by day and `{}` by night. {} sprites, one per state.",
                pair("light"),
                pair("dark"),
                p.sprites.len()
            ),
        ),
        text(&format!("pk-{}-words", p.name), &words.join(" · ")),
    ];
    let foot = b!(List(List::new(links(p)).id(format!("pk-{}-links", p.name))));
    section(
        &format!("pk-{}", p.name),
        label,
        head.into_iter().chain(shots).chain([foot]).collect(),
    )
}

/// The Examples page: a card per sample scheme to wear on this page, and a section per pack with its sprites and links.
pub fn examples(schemes: &[Sample], packs: &[Pack]) -> Page {
    let intro = vec![
        text(
            "x-intro",
            &format!(
                "Sample colour schemes and theme packs from [`examples/`]({REPO}/tree/main/examples). blocks reads none of them at run time: an app copies the files it wants. **Wear it** puts a scheme on this page only; **take it off** puts back the look you had."
            ),
        ),
        title("x-schemes", &format!("Schemes · {}", schemes.len())),
    ];
    let cards = schemes.iter().map(card);
    let packs_title = title("x-packs", &format!("Packs · {}", packs.len()));
    let body = intro
        .into_iter()
        .chain(cards)
        .chain([packs_title])
        .chain(packs.iter().map(pack))
        .collect();
    page(
        "examples",
        "examples.html",
        "Examples",
        "The sample colour schemes and theme packs in examples/: wear a scheme on the page, see each pack's sprites.",
        body,
    )
}

/// The site CSS each scheme card needs: its scheme's tokens scoped to the card, and the worn card's ring and [take it off].
pub fn css(schemes: &[Sample]) -> String {
    let mut out = String::new();
    for s in schemes {
        let id = worn(s);
        out.push_str(&format!(
            "[data-id={id}]{{{}}}\nhtml[data-look=\"{id}\"] [data-id={id}]{{outline:3px solid var(--fg);outline-offset:3px}}\nhtml[data-look=\"{id}\"] [data-id=wear-{name}]{{display:none}}\nhtml[data-look=\"{id}\"] [data-id=off-{name}]{{display:inline-flex}}\n",
            crate::vars(&s.scheme),
            name = s.name
        ));
    }
    out
}
