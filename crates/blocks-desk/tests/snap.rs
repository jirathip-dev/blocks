use std::path::{Path, PathBuf};

use blocks::theme::Mode;
use blocks::tree::Step;
use blocks::Block;
use blocks_desk::{Desk, Want};
use blocks_desktop::{Kit, Look};
use serde_json::json;

fn dir(name: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("tests").join(name)
}

fn shot(sample: &str, fonts: &[&str], height: u16, mode: Mode) -> Vec<u8> {
    let look = Look {
        mode: Some(mode),
        still: true,
        ..Look::default()
    };
    let screen = std::fs::read_to_string(dir(sample).join("screen.json")).unwrap();
    let mut desk = Desk::new(serde_json::from_str(&screen).unwrap())
        .size(390, height)
        .kit(Kit::new(look));
    for f in fonts {
        desk = desk.font(std::fs::read(dir(f)).unwrap());
    }
    let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
    let mut run = desk.run(&steps);
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{sample}: {:?}", run.faults);
    run.shots.remove(0).png
}

fn same(sample: &str, fonts: &[&str], height: u16) {
    for (mode, name) in [(Mode::Light, "light-390.png"), (Mode::Dark, "dark-390.png")] {
        let (path, png) = (dir(sample).join(name), shot(sample, fonts, height, mode));
        if std::env::var_os("BLESS").is_some() {
            std::fs::write(&path, &png).unwrap();
        }
        assert!(std::fs::read(path).unwrap() == png, "{sample}/{name} differs");
    }
}

#[test]
fn latin_thai_and_cjk_are_the_checked_in_pngs_in_light_and_dark() {
    same("scripts", &["thai/NotoSansThai-Regular.ttf"], 420);
}

const RTL_FONTS: [&str; 2] = ["rtl/NotoSansHebrew-Regular.ttf", "rtl/NotoSansArabic-Regular.ttf"];

#[test]
fn the_right_to_left_sample_is_the_checked_in_png_in_light_and_dark() {
    same("rtl", &RTL_FONTS, 844);
}

#[test]
fn each_kind_egui_draws_has_one_right_to_left_block_drawn_alone_in_reading_order() {
    let mut files: Vec<String> = std::fs::read_dir(dir("rtl/kind"))
        .unwrap()
        .map(|e| e.unwrap().path().file_stem().unwrap().to_string_lossy().into_owned())
        .collect();
    files.sort();
    let mut kinds: Vec<String> = blocks_desktop::kinds().iter().map(ToString::to_string).collect();
    kinds.sort();
    assert_eq!(
        files, kinds,
        "tests/rtl/kind/ holds one <kind>.json per kind egui draws natively"
    );
    for kind in kinds {
        let text = std::fs::read_to_string(dir("rtl/kind").join(format!("{kind}.json"))).unwrap();
        let block: serde_json::Value = serde_json::from_str(&text).unwrap();
        assert_eq!(block["type"], kind.as_str(), "rtl/kind/{kind}.json");
        let mut desk = Desk::new(serde_json::from_value(block).unwrap()).size(390, 844);
        for f in RTL_FONTS {
            desk = desk.font(std::fs::read(dir(f)).unwrap());
        }
        let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
        let mut run = desk.run(&steps);
        run.check(&Want::default());
        assert!(run.faults.is_empty(), "rtl/kind/{kind}.json: {:?}", run.faults);
    }
}

#[test]
fn a_tap_opens_a_folded_code_part_and_both_states_pass_the_check() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks/prose.json");
    let prose: Block = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let tap = json!([{"shot": {"name": "shut"}}, {"tap": {"id": "about"}}, {"shot": {"name": "open"}}]);
    let steps: Vec<Step> = serde_json::from_value(tap).unwrap();
    let mut run = Desk::new(prose).run(&steps);
    run.check(&Want::default());
    assert!(
        run.faults.is_empty() && run.report.dropped.is_empty(),
        "{:?}",
        run.faults
    );
    let tall: Vec<f64> = run.shots.iter().map(|s| s.tree.rect.unwrap()[3]).collect();
    assert!(
        (tall[0] - tall[1]).abs() > 1.0,
        "the tap left the code folded: {tall:?}"
    );
}

#[test]
fn markdown_text_is_the_checked_in_png_at_1440() {
    let screen = std::fs::read_to_string(dir("markdown").join("screen.json")).unwrap();
    let look = Look {
        mode: Some(Mode::Light),
        still: true,
        ..Look::default()
    };
    let desk = Desk::new(serde_json::from_str(&screen).unwrap())
        .size(1440, 600)
        .kit(Kit::new(look));
    let steps: Vec<Step> = serde_json::from_value(json!([{"shot": {"name": "s"}}])).unwrap();
    let mut run = desk.run(&steps);
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
    let png = run.shots.remove(0).png;
    let path = dir("markdown").join("light-1440.png");
    if std::env::var_os("BLESS").is_some() {
        std::fs::write(&path, &png).unwrap();
    }
    assert!(std::fs::read(path).unwrap() == png, "markdown/light-1440.png differs");
}
