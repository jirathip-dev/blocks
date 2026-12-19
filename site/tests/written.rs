use std::fs;
use std::path::Path;

mod support;
use support::{block, build, screen_of};

use serde_json::Value;

#[test]
fn llms_txt_links_every_kind_to_its_markdown_twin_and_the_copy_button_carries_it() {
    let out = build("llms");
    let llms = fs::read_to_string(out.join("llms.txt")).unwrap();
    assert!(llms.starts_with("# blocks\n\n> "));
    for want in [
        "skill/blocks/SKILL.md)",
        "docs/theme.md)",
        "docs/guard.md)",
        "skill/blocks/examples/ok-queue.md)",
    ] {
        assert!(llms.contains(want), "llms.txt: no {want}");
    }
    for k in blocks_core::Block::KINDS {
        let link = format!("- [{k}](https://blocks-ui.pages.dev/kind-{k}.md): ");
        assert!(llms.contains(&link), "llms.txt: no entry for {k}");
        let md = fs::read_to_string(out.join(format!("kind-{k}.md"))).unwrap();
        assert!(md.starts_with(&format!("# `{k}`\n\n")), "kind-{k}.md");
        let fields = if Path::new(env!("CARGO_MANIFEST_DIR"))
            .join(format!("../skill/blocks/kinds/{k}.md"))
            .exists()
        {
            "\n## Fields\n\n| field | type | |\n"
        } else {
            "\n## Fields\n\nA retired name with no skill page: [upgrade.md]("
        };
        for part in ["\n## Rust\n\n", "```rust\n", "\n## JSON\n\n```json\n", fields] {
            assert!(md.contains(part), "kind-{k}.md: no {part:?}");
        }
        let html = fs::read_to_string(out.join(format!("kind-{k}.html"))).unwrap();
        let screen = screen_of(&html);
        let copy = block(&screen, "copy-page").unwrap();
        assert_eq!(copy["label"], "Copy page", "kind-{k}");
        assert_eq!(
            copy["tap"]["copy"].as_str(),
            Some(md.as_str()),
            "kind-{k}: the button copies other text"
        );
        assert!(html.contains("data-copy=\""), "kind-{k}: the static button has no copy");
    }
}

fn listed(dir: &Path) -> Vec<String> {
    let mut all: Vec<String> = fs::read_dir(dir)
        .unwrap()
        .map(|f| f.unwrap().file_name().into_string().unwrap())
        .collect();
    all.sort();
    all
}

#[test]
fn the_examples_page_has_a_card_for_every_scheme_file_and_a_section_for_every_pack() {
    let out = build("examples");
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../examples");
    let screen = screen_of(&fs::read_to_string(out.join("examples.html")).unwrap());
    let css = fs::read_to_string(out.join("site.css")).unwrap();
    let schemes: Vec<String> = listed(&root.join("schemes"))
        .into_iter()
        .map(|f| f.strip_suffix(".json").unwrap().to_string())
        .collect();
    assert_ne!(schemes.len(), 0, "examples/schemes has no scheme");
    for name in &schemes {
        scheme_card(&root, &screen, &css, name);
    }
    let packs: Vec<String> = listed(&root.join("packs"))
        .into_iter()
        .filter(|p| root.join("packs").join(p).is_dir())
        .collect();
    assert_ne!(packs.len(), 0, "examples/packs has no pack");
    for pack in &packs {
        pack_section(&root, &out, &screen, pack);
    }
}

fn scheme_card(root: &Path, screen: &Value, css: &str, name: &str) {
    let id = format!("sc-{name}");
    let card = block(screen, &id).unwrap_or_else(|| panic!("no card for {name}"));
    let text = serde_json::to_string(card).unwrap();
    assert!(text.contains(&format!("`{name}.json`")), "{name}: no file name");
    let strip = block(card, &format!("strip-{id}")).unwrap_or_else(|| panic!("{name}: no swatch"));
    assert_eq!(strip["type"], "text", "{name}: the colour strip is not plain text");
    assert_eq!(
        block(card, &format!("wear-{name}")).unwrap()["tap"]["sheet"],
        format!("wear:{id}")
    );
    assert_eq!(
        block(card, &format!("off-{name}")).unwrap()["tap"]["sheet"],
        "look:back"
    );
    let file: Value =
        serde_json::from_str(&fs::read_to_string(root.join(format!("schemes/{name}.json"))).unwrap()).unwrap();
    let bg = file["tokens"]["--bg"].as_str().unwrap();
    assert!(
        css.contains(&format!("[data-id={id}]{{--bg:{bg};")),
        "{name}: its --bg is not on its card"
    );
}

fn pack_section(root: &Path, out: &Path, screen: &Value, pack: &str) {
    let section = block(screen, &format!("pk-{pack}")).unwrap_or_else(|| panic!("no section for {pack}"));
    let shots: Vec<&Value> = section["blocks"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|b| b["type"] == "media")
        .collect();
    assert!(!shots.is_empty(), "{pack}: no sprites");
    for s in shots {
        let src = s["src"].as_str().unwrap();
        assert!(out.join(src).is_file(), "{pack}: {src} was not written");
        assert!(
            fs::read_to_string(out.join(src)).unwrap().starts_with("<svg"),
            "{pack}: {src}"
        );
    }
    let files = block(section, &format!("pk-{pack}-files")).unwrap_or_else(|| panic!("{pack}: no files link"));
    assert!(files["tap"]["open"]
        .as_str()
        .unwrap()
        .ends_with(&format!("/tree/main/examples/packs/{pack}")));
    let link = block(section, &format!("pk-{pack}-design")).unwrap_or_else(|| panic!("{pack}: no design link"));
    let to = link["tap"]["open"].as_str().unwrap();
    let design = to.split("/tree/main/examples/design/").nth(1).unwrap();
    assert!(
        design == pack || design.starts_with(&format!("{pack}-")),
        "{pack}: links {design}"
    );
    assert!(
        root.join("design").join(design).is_dir(),
        "{pack}: {design} is no folder"
    );
}

#[test]
fn the_new_style_axes_draw_no_control_that_does_nothing() {
    let out = build("styles");
    let html = fs::read_to_string(out.join("styles.html")).unwrap();
    for axis in ["page", "current", "frames", "corners", "sizes"] {
        let at = html.find(&format!("data-id=\"axis-{axis}\"")).unwrap();
        let rest = &html[at + 1..];
        let s = &rest[..rest.find("data-id=\"axis-").unwrap_or(rest.len())];
        for kind in ["button", "chips"] {
            assert!(!s.contains(&format!("data-block=\"{kind}\"")), "{axis}: draws {kind}");
        }
        assert!(s.contains("data-block=\"card\""), "{axis}: no sample card");
    }
}

#[test]
fn the_colour_axis_draws_each_token_as_a_swatch_that_wears_the_look_with_no_per_look_css() {
    let out = build("swatches");
    let html = fs::read_to_string(out.join("styles.html")).unwrap();
    let css = fs::read_to_string(out.join("site.css")).unwrap();
    for t in [
        "--bg", "--card", "--edge", "--fg", "--mute", "--l", "--g", "--a", "--r", "--c",
    ] {
        let chip = format!("<span class=\"rsw b-row__figure\" role=\"img\" aria-label=\"{t}\" title=\"{t}\" style=\"--sw:var({t})\"></span>");
        assert_eq!(html.matches(&chip).count(), 1, "{t}: not one swatch");
    }
    assert!(
        !css.contains("data-id^=sw-"),
        "site.css still toggles a swatch list per look"
    );
    assert!(!html.contains("STAND-IN"), "the swatch stand-in is still drawn");
}

#[test]
fn the_styles_sample_buttons_post_nothing_to_the_static_site() {
    let out = build("styles-post");
    let html = fs::read_to_string(out.join("styles.html")).unwrap();
    for id in ["radius-save", "radius-cancel", "fills-approve", "labels-retry"] {
        assert!(html.contains(&format!("\"id\":\"{id}\"")), "{id}: not drawn");
    }
    assert!(!html.contains("\"action\":"), "a sample button sends an action");
    for id in ["radius-save", "radius-cancel", "fills-approve", "labels-retry"] {
        let at = html.find(&format!("data-id=\"{id}\"")).unwrap();
        let tag = &html[at..at + html[at..].find('>').unwrap()];
        assert!(
            tag.contains("data-sheet=\"specimen.html\""),
            "{id}: a tap shows nothing"
        );
    }
    let note = screen_of(&fs::read_to_string(out.join("specimen.html")).unwrap());
    assert_eq!(block(&note, "specimen-note").unwrap()["type"], "toast");
}

#[test]
fn every_page_names_the_tab_icon_the_site_ships() {
    let out = build("icon");
    assert!(out.join("media/icon.svg").is_file());
    for f in ["index.html", "examples.html", "kind-button.html"] {
        let html = fs::read_to_string(out.join(f)).unwrap();
        assert!(html.contains("<link rel=\"icon\" href=\"media/icon.svg\">"), "{f}");
    }
}

#[test]
fn curated_presets_appear_in_the_look_switcher_and_styles_page() {
    let out = build("presets");
    let index = fs::read_to_string(out.join("index.html")).unwrap();
    let styles = fs::read_to_string(out.join("styles.html")).unwrap();
    let css = fs::read_to_string(out.join("site.css")).unwrap();
    for (id, label) in [
        ("slate", "Slate"),
        ("editorial", "Editorial"),
        ("air", "Air"),
        ("compact", "Compact"),
    ] {
        assert!(
            index.contains(&format!("data-sheet=\"look:{id}\"")),
            "index missing look:{id}"
        );
        assert!(index.contains(label), "index missing {label}");
        assert!(
            styles.contains(&format!("data-id=\"code-{id}\"")),
            "styles missing code-{id}"
        );
        assert!(styles.contains(label), "styles missing {label}");
        assert!(css.contains(&format!("html[data-look={id}]")), "site.css missing {id}");
    }
    assert!(
        index.contains("data-sheet=\"look:terminal\""),
        "terminal preset must remain available"
    );
}
