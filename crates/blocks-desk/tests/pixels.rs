use std::path::{Path, PathBuf};

use blocks_core::theme::{default, Mode};
use blocks_core::tree::{Node, Step};
use blocks_core::Block;
use blocks_desk::{Desk, Shot};
use blocks_desktop::{Kit, Look};
use egui::emath::Numeric;
use serde_json::json;

fn thai() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/thai")
}

fn light(screen: Block) -> Desk {
    let look = Look {
        mode: Some(Mode::Light),
        ..Look::default()
    };
    Desk::new(screen).kit(Kit::new(look))
}

fn bg() -> [u8; 4] {
    let hex = default().light.tokens.bg.as_str().to_owned();
    let byte = |i: usize| u8::from_str_radix(&hex[i..i + 2], 16).unwrap();
    [byte(1), byte(3), byte(5), 255]
}

fn shot(desk: Desk) -> Shot {
    let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
    desk.run(&steps).shots.remove(0)
}

fn decode(png: &[u8]) -> (usize, usize, Vec<[u8; 4]>) {
    assert_eq!(&png[..8], b"\x89PNG\r\n\x1a\n");
    let (mut at, mut w, mut h, mut z) = (8, 0, 0, vec![]);
    while at < png.len() {
        let n = usize::try_from(u32::from_be_bytes(png[at..at + 4].try_into().unwrap())).unwrap();
        let data = &png[at + 8..at + 8 + n];
        match &png[at + 4..at + 8] {
            b"IHDR" => {
                w = usize::try_from(u32::from_be_bytes(data[..4].try_into().unwrap())).unwrap();
                h = usize::try_from(u32::from_be_bytes(data[4..8].try_into().unwrap())).unwrap();
                assert_eq!(data[8..], [8, 6, 0, 0, 0]);
            }
            b"IDAT" => z.extend_from_slice(data),
            _ => {}
        }
        at += 12 + n;
    }
    let (mut raw, mut i) = (vec![], 2);
    loop {
        let len = usize::from(u16::from_le_bytes([z[i + 1], z[i + 2]]));
        raw.extend_from_slice(&z[i + 5..i + 5 + len]);
        i += 5 + len;
        if z[i - 5 - len] & 1 == 1 {
            break;
        }
    }
    assert_eq!(raw.len(), (w * 4 + 1) * h);
    let px = raw
        .chunks(w * 4 + 1)
        .flat_map(|r| r[1..].chunks(4).map(|p| p.try_into().unwrap()))
        .collect();
    (w, h, px)
}

fn find<'a>(n: &'a Node, id: &str) -> &'a Node {
    fn at<'a>(n: &'a Node, id: &str) -> Option<&'a Node> {
        if n.id.as_deref() == Some(id) {
            return Some(n);
        }
        n.children.iter().find_map(|c| at(c, id))
    }
    at(n, id).unwrap()
}

fn inside(px: &[[u8; 4]], w: usize, [x, y, rw, rh]: [f64; 4]) -> Vec<[u8; 4]> {
    let (x0, y0) = (usize::from_f64(x), usize::from_f64(y));
    let (x1, y1) = (usize::from_f64(x + rw), usize::from_f64(y + rh));
    (y0..y1).flat_map(|y| (x0..x1).map(move |x| px[y * w + x])).collect()
}

#[test]
fn a_tiny_screen_is_a_png_any_decoder_reads_byte_for_byte() {
    let screen: Block = serde_json::from_value(json!({"type": "screen", "id": "s"})).unwrap();
    let png = shot(light(screen).size(2, 1)).png;
    let want = [
        137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 2, 0, 0, 0, 1, 8, 6, 0, 0, 0, 244, 34,
        127, 138, 0, 0, 0, 20, 73, 68, 65, 84, 120, 1, 1, 9, 0, 246, 255, 0, 246, 246, 246, 255, 246, 246, 246, 255,
        34, 215, 7, 195, 155, 128, 156, 113, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ];
    assert_eq!(png, want);
}

#[test]
fn text_is_inked_inside_its_rect_and_the_rest_is_the_schemes_background() {
    let screen: Block = serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [
        {"type": "text", "id": "a", "text": "Build green"}
    ]}))
    .unwrap();
    let s = shot(light(screen).size(390, 300));
    let (w, h, px) = decode(&s.png);
    assert_eq!((w, h), (390, 300));
    let bg = bg();
    assert_eq!(bg, [246, 246, 246, 255]);
    let text = inside(&px, w, find(&s.tree, "a").rect.unwrap());
    assert!(text.iter().filter(|p| **p != bg).count() > 40, "{text:?}");
    let [_, y, _, th] = find(&s.tree, "a").rect.unwrap();
    let below = usize::from_f64(y + th + 2.0);
    assert!(px[below * w..].iter().all(|p| *p == bg));
}

#[test]
fn thai_draws_with_the_given_font_and_a_paragraph_wraps_inside_390() {
    let text = std::fs::read_to_string(thai().join("screen.json")).unwrap();
    let screen: Block = serde_json::from_str(&text).unwrap();
    let font = std::fs::read(thai().join("NotoSansThai-Regular.ttf")).unwrap();
    let with = |w: u16| {
        let desk = Desk::new(screen.clone()).size(w, 844).font(font.clone());
        let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
        let mut run = desk.run(&steps);
        run.check(&blocks_desk::Want::default());
        assert!(run.faults.is_empty(), "{:?}", run.faults);
        run.shots.remove(0)
    };
    let (narrow, wide) = (with(390), with(1440));
    let [_, _, nw, nh] = find(&narrow.tree, "note").rect.unwrap();
    let [_, _, _, wh] = find(&wide.tree, "note").rect.unwrap();
    assert!(nw <= 390.0 && nh > 2.0 * wh, "{nw}x{nh} at 390, {wh} high at 1440");
    let bare = shot(Desk::new(screen).size(390, 844));
    let (w, _, px) = decode(&narrow.png);
    let (_, _, plain) = decode(&bare.png);
    for id in ["thai", "order", "note"] {
        let r = find(&narrow.tree, id).rect.unwrap();
        assert_ne!(
            inside(&px, w, r),
            inside(&plain, w, r),
            "{id} looks the same without the font"
        );
    }
}

#[test]
fn each_format_is_drawn_red_in_an_attachment_an_images_a_media_and_a_choice_tile() {
    use blocks_desktop::Pictures;
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../blocks-desktop/tests/pictures");
    for name in ["red.png", "red.jpg", "red.webp"] {
        let src = dir.join(name).to_string_lossy().into_owned();
        let screen: Block = serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [
            {"type": "message", "id": "m", "role": "agent", "name": "Ann",
             "files": [{"name": "shot", "src": src, "tap": {"url": src}}]},
            {"type": "images", "id": "shots", "items": [{"src": src, "alt": "shot"}]},
            {"type": "media", "id": "chart", "src": src, "alt": "chart", "width": 64, "height": 64},
            {"type": "choice", "id": "c", "action": "pick", "options": [{"value": "a", "label": "A", "src": src}]}
        ]}))
        .unwrap();
        let look = Look {
            mode: Some(Mode::Light),
            ..Look::default()
        };
        let kit = Kit::new(look).pictures(Pictures::new(|src| std::fs::read(src).ok()));
        let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
        let mut run = Desk::new(screen).kit(kit).run(&steps);
        run.check(&blocks_desk::Want::default());
        assert!(run.faults.is_empty(), "{name}: {:?}", run.faults);
        let s = run.shots.remove(0);
        let (w, _, px) = decode(&s.png);
        for id in ["m", "shots", "chart", "c"] {
            let red = inside(&px, w, find(&s.tree, id).rect.unwrap())
                .into_iter()
                .filter(|[r, g, b, _]| *r > 200 && *g < 60 && *b < 60)
                .count();
            assert!(red > 400, "{name} in {id}: {red} red pixels");
        }
    }
}

fn sidebar(home: Option<&str>, inbox: &str) -> Block {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks/sidebar.json");
    let mut side: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let links = &mut side["groups"][0]["links"];
    assert_eq!(
        (&links[0]["label"], &links[1]["label"]),
        (&json!("Home"), &json!("Inbox"))
    );
    links[1]["icon"] = json!(inbox);
    match home {
        Some(src) => links[0]["image"] = json!(src),
        None => drop(links[0].as_object_mut().unwrap().remove("image")),
    }
    serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [side]})).unwrap()
}

fn side_px(screen: Block) -> Vec<[u8; 4]> {
    let s = shot(light(screen).size(1440, 900));
    assert_eq!(find(&s.tree, "side").drawn, blocks_core::tree::Drawn::Native);
    let (w, _, px) = decode(&s.png);
    inside(&px, w, find(&s.tree, "side").rect.unwrap())
}

const FIXTURE_PNG: &str =
    "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mOQz39NEmIY1TCqYfhqAACg0HkQHKvk/AAAAABJRU5ErkJggg==";
const PNG_BLUE: [u8; 4] = [0x1f, 0x6f, 0xeb, 255];

#[test]
fn the_sidebar_fixture_draws_its_image_icon_and_its_glyph_icons_at_1440() {
    let png = format!("data:image/png;base64,{FIXTURE_PNG}");
    let blue = |px: &[[u8; 4]]| px.iter().filter(|p| **p == PNG_BLUE).count();
    let fixture = side_px(sidebar(Some(&png), "✉"));
    let glyph = side_px(sidebar(None, "✉"));
    assert!(blue(&fixture) >= 14 * 14, "{} blue", blue(&fixture));
    assert!(blue(&glyph) < 14 * 14 / 2, "{} blue without the image", blue(&glyph));
    assert_ne!(
        side_px(sidebar(Some(&png), " ")),
        fixture,
        "the Inbox glyph draws nothing"
    );
}

#[test]
fn an_svg_icon_source_falls_back_to_the_glyph() {
    let svg = side_px(sidebar(Some(&format!("data:image/svg+xml;base64,{FIXTURE_PNG}")), "✉"));
    assert_eq!(svg, side_px(sidebar(None, "✉")));
}

fn clean_dark(surface: &str, opaque: bool) -> (Look, [u8; 3], [u8; 3]) {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../site/looks.json");
    let file: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let mut style = file["clean"]["style"].clone();
    style["surface"] = json!(surface);
    let hex = |k: &str| {
        let h = file["clean"]["schemes"]["dark"]["tokens"][k]
            .as_str()
            .unwrap()
            .to_owned();
        [1, 3, 5].map(|i| u8::from_str_radix(&h[i..i + 2], 16).unwrap())
    };
    let look = Look {
        schemes: serde_json::from_value(file["clean"]["schemes"].clone()).unwrap(),
        mode: Some(Mode::Dark),
        style: Some(serde_json::from_value(style).unwrap()),
        still: true,
        opaque,
        ..Look::default()
    };
    (look, hex("--card"), hex("--fg"))
}

fn grounds(look: Look, width: u16) -> Vec<[u8; 3]> {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/screens/glass.json");
    let screen: Block = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let s = shot(Desk::new(screen).kit(Kit::new(look)).size(width, 4000));
    let (w, _, px) = decode(&s.png);
    ["ask-pill", "appearance-sheet"]
        .iter()
        .map(|id| {
            let [x, y, _, h] = find(&s.tree, id).rect.unwrap();
            let [r, g, b, _] = px[usize::from_f64(y + h / 2.0) * w + usize::from_f64(x + 4.0)];
            [r, g, b]
        })
        .collect()
}

fn contrast(a: [u8; 3], b: [u8; 3]) -> f64 {
    let lum = |c: [u8; 3]| {
        let l = c.map(|v| {
            let v = f64::from(v) / 255.0;
            if v <= 0.039_28 {
                v / 12.92
            } else {
                ((v + 0.055) / 1.055).powf(2.4)
            }
        });
        0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]
    };
    let (x, y) = (lum(a), lum(b));
    (x.max(y) + 0.05) / (x.min(y) + 0.05)
}

#[test]
fn clean_darks_pill_and_sheet_wear_the_translucent_glass_at_390_and_1440_and_go_opaque_with_reduced_transparency() {
    for width in [390, 1440] {
        let (look, card, fg) = clean_dark("glass", false);
        for got in grounds(look, width) {
            assert_ne!(got, card, "{width}: glass draws the opaque card");
            assert!(contrast(got, fg) >= 4.5, "{width}: {got:?}");
        }
        for (surface, opaque) in [("glass", true), ("solid", false)] {
            let (look, card, _) = clean_dark(surface, opaque);
            let got = grounds(look, width);
            assert_eq!(got[0], card, "{width} {surface} opaque={opaque}: the pill");
            if opaque {
                assert_eq!(got[1], card, "{width}: the sheet with reduced transparency");
            }
        }
    }
}

fn fixture(name: &str) -> serde_json::Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join(format!("../../fixtures/blocks/{name}.json"));
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn sized(v: &serde_json::Value, w: u16) -> Shot {
    shot(Desk::new(serde_json::from_value(v.clone()).unwrap()).size(w, 844))
}

#[test]
fn a_bar_false_screen_starts_with_its_first_block_and_keeps_its_title_as_its_name_at_390_and_1440() {
    let bare = fixture("screen-bare");
    let mut barred = bare.clone();
    barred.as_object_mut().unwrap().remove("bar");
    for w in [390, 1440] {
        let (off, on) = (sized(&bare, w), sized(&barred, w));
        assert_eq!(off.tree.name, "Home");
        let [_, y_off, _, _] = find(&off.tree, "chats").rect.unwrap();
        let [_, y_on, _, _] = find(&on.tree, "chats").rect.unwrap();
        assert!(
            y_off + 10.0 < y_on,
            "at {w} the list starts at {y_off} without the bar, {y_on} under it"
        );
    }
}

#[test]
fn a_medium_width_screen_centres_its_blocks_in_880_at_1440_and_fills_390_and_its_nav_keeps_its_width() {
    let capped = fixture("screen-column");
    let mut plain = capped.clone();
    plain.as_object_mut().unwrap().remove("width");
    for w in [390, 1440] {
        let (c, p) = (sized(&capped, w), sized(&plain, w));
        assert_eq!(
            find(&c.tree, "column-nav").rect,
            find(&p.tree, "column-nav").rect,
            "at {w}"
        );
        let [x, _, fw, _] = find(&c.tree, "profile").rect.unwrap();
        let [px, _, pw, _] = find(&p.tree, "profile").rect.unwrap();
        if w == 1440 {
            assert!(fw <= 880.0 && fw > 800.0 && pw > 1000.0, "{fw} capped, {pw} plain");
            assert!(
                ((x - px) - (px + pw - x - fw)).abs() <= 2.0,
                "centred: {x},{fw} in {px},{pw}"
            );
        } else {
            assert_eq!((x, fw), (px, pw));
        }
    }
}

#[test]
fn a_narrow_media_picture_is_centred_in_a_wide_column_and_scales_down_in_a_narrower_one() {
    use blocks_desktop::Pictures;
    let src = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../blocks-desktop/tests/pictures/red.png")
        .to_string_lossy()
        .into_owned();
    let screen: Block = serde_json::from_value(json!({
        "type": "screen", "id": "s", "width": "narrow",
        "blocks": [{"type": "media", "id": "card", "src": src, "alt": "Name card", "width": 240, "height": 360}]
    }))
    .unwrap();
    let render = |w: u16, h: u16| {
        let look = Look {
            mode: Some(Mode::Light),
            ..Look::default()
        };
        let kit = Kit::new(look).pictures(Pictures::new(|s| std::fs::read(s).ok()));
        let s = shot(Desk::new(screen.clone()).kit(kit).size(w, h));
        let (pw, _, px) = decode(&s.png);
        let xs: Vec<usize> = px
            .iter()
            .enumerate()
            .filter(|(_, [r, g, b, _])| *r > 200 && *g < 60 && *b < 60)
            .map(|(i, _)| i % pw)
            .collect();
        let min_x = *xs.iter().min().unwrap();
        let max_x = *xs.iter().max().unwrap() + 1;
        (find(&s.tree, "card").rect.unwrap(), max_x - min_x, min_x, max_x)
    };
    let f = |n: usize| f64::from(u32::try_from(n).unwrap());
    let ([bx, _, bw, bh], rw, min_x, max_x) = render(1440, 900);
    assert!((f(rw) - 240.0).abs() <= 2.0 && (bh - 360.0).abs() <= 2.0, "{rw}x{bh}");
    let (left, right) = (f(min_x) - bx, bx + bw - f(max_x));
    assert!(left > 100.0 && (left - right).abs() <= 2.0, "left={left} right={right}");

    let ([_, _, tw, tbh], nrw, _, _) = render(200, 600);
    assert!(
        nrw <= 200 && (f(nrw) - tw).abs() <= 2.0 && tbh < 320.0,
        "{nrw}/{tw} h={tbh}"
    );
}
