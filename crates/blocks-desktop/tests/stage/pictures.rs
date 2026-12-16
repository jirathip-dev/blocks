use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::Receiver;
use std::sync::{mpsc, Arc, Mutex};
use std::time::Duration;

use blocks_core::tree::Drawn as Way;
use blocks_desktop::{Kit, Pictures, Stage};
use egui::accesskit::Role;
use egui::epaint::{ImageData, ImageDelta};
use egui::{Context, FullOutput, Id, RawInput, TextureId};
use serde_json::{json, Value};

fn fixture(name: &str) -> String {
    let p: PathBuf = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/pictures").join(name);
    p.to_string_lossy().into_owned()
}

fn screen(blocks: &Value) -> Stage {
    let mut stage = Stage::default();
    let v = json!({"type": "screen", "id": "s", "blocks": blocks});
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    stage
}

fn media(src: &str) -> Value {
    json!({"type": "media", "id": "chart", "src": src, "alt": "a chart", "width": 64, "height": 48})
}

type Landed = Arc<Mutex<Receiver<()>>>;

fn context() -> Context {
    let ctx = Context::default();
    ctx.enable_accesskit();
    let (tell, landed) = mpsc::channel();
    ctx.set_request_repaint_callback(move |_| {
        tell.send(()).ok();
    });
    let landed: Landed = Arc::new(Mutex::new(landed));
    ctx.data_mut(|d| d.insert_temp(Id::NULL, landed));
    ctx
}

#[derive(Default)]
struct Seen {
    made: Vec<(TextureId, ImageDelta)>,
    freed: Vec<TextureId>,
}

impl Seen {
    fn add(&mut self, mut out: FullOutput) -> FullOutput {
        for (id, deltas) in &out.textures_delta.set {
            if *id != TextureId::default() {
                self.made.extend(deltas.iter().map(|d| (*id, d.clone())));
            }
        }
        self.freed.extend(out.textures_delta.free.iter().copied());
        out.textures_delta.clear();
        out
    }
}

fn pass(ctx: &Context, stage: &mut Stage, kit: &Kit, seen: &mut Seen) -> FullOutput {
    seen.add(ctx.run_ui(RawInput::default(), |ui| {
        stage.show(ui, kit, 0.0);
    }))
}

fn settle(ctx: &Context, stage: &mut Stage, kit: &Kit, seen: &mut Seen) -> FullOutput {
    let landed: Landed = ctx.data(|d| d.get_temp(Id::NULL)).unwrap();
    let landed = landed.lock().unwrap();
    let mut out = pass(ctx, stage, kit, seen);
    while stage.loading() > 0 {
        if !ctx.has_requested_repaint() {
            landed.recv_timeout(Duration::from_secs(10)).unwrap();
        }
        out = pass(ctx, stage, kit, seen);
    }
    out
}

fn counted(fetch: impl Fn(&str) -> Option<Vec<u8>> + Send + Sync + 'static) -> (Pictures, Arc<AtomicUsize>) {
    let calls = Arc::new(AtomicUsize::new(0));
    let count = calls.clone();
    let p = Pictures::new(move |src| {
        count.fetch_add(1, Ordering::SeqCst);
        fetch(src)
    });
    (p, calls)
}

fn files() -> Kit {
    Kit::default().pictures(Pictures::new(|src| std::fs::read(src).ok()))
}

fn names(out: &FullOutput) -> Vec<String> {
    let mut all: Vec<String> = out
        .platform_output
        .accesskit_update
        .as_ref()
        .unwrap()
        .nodes
        .iter()
        .flat_map(|(_, n)| [n.label(), n.value()])
        .flatten()
        .map(String::from)
        .collect();
    all.sort();
    all
}

fn pictured(out: &FullOutput) -> Vec<String> {
    let nodes = &out.platform_output.accesskit_update.as_ref().unwrap().nodes;
    let images = nodes.iter().filter(|(_, n)| n.role() == Role::Image);
    images.filter_map(|(_, n)| n.label().map(String::from)).collect()
}

fn rect(stage: &Stage, id: &str) -> [f64; 4] {
    stage.drawn().unwrap().hits[id].rect
}

fn way(stage: &Stage, kind: &str) -> Way {
    fn at(n: &blocks_core::tree::Node, kind: &str) -> Option<Way> {
        if n.kind == kind {
            return Some(n.drawn);
        }
        n.children.iter().find_map(|c| at(c, kind))
    }
    at(&stage.drawn().unwrap().tree, kind).unwrap()
}

fn middle(delta: &ImageDelta) -> [u8; 4] {
    let ImageData::Color(image) = &delta.image;
    let [w, h] = image.size;
    image.pixels[(h / 2) * w + w / 2].to_array()
}

#[test]
fn png_jpeg_and_webp_each_decode_to_an_8x8_red_texture_in_a_media_block() {
    for name in ["red.png", "red.jpg", "red.webp"] {
        let ctx = context();
        let mut seen = Seen::default();
        let mut stage = screen(&json!([media(&fixture(name))]));
        settle(&ctx, &mut stage, &files(), &mut seen);
        assert_eq!(seen.made.len(), 1, "{name}");
        let (_, delta) = &seen.made[0];
        assert_eq!(delta.image.size(), [8, 8], "{name}");
        let [r, g, b, a] = middle(delta);
        assert!(r > 240 && g < 16 && b < 16 && a == 255, "{name}: {r} {g} {b} {a}");
        assert_eq!(way(&stage, "media"), Way::Native);
    }
}

#[test]
fn a_url_and_a_local_path_both_draw_through_the_apps_fetch() {
    let bytes = std::fs::read(fixture("red.webp")).unwrap();
    let kit = Kit::default().pictures(Pictures::new(move |src| match src {
        "https://example.test/a.webp" => Some(bytes.clone()),
        path => std::fs::read(path).ok(),
    }));
    let ctx = context();
    let mut seen = Seen::default();
    let both = json!([{"type": "images", "id": "shots", "items": [
        {"src": "https://example.test/a.webp", "alt": "from the web"},
        {"src": fixture("red.png"), "alt": "from a file"}
    ]}]);
    let mut stage = screen(&both);
    let out = settle(&ctx, &mut stage, &kit, &mut seen);
    assert_eq!(seen.made.len(), 2);
    assert!(names(&out).contains(&"from the web".to_owned()));
    assert!(names(&out).contains(&"from a file".to_owned()));
}

#[test]
fn a_pass_returns_while_fetch_is_held_and_the_placeholder_is_the_pictures_box() {
    let (open, gate) = mpsc::channel::<()>();
    let gate = Mutex::new(gate);
    let kit = Kit::default().pictures(Pictures::new(move |src| {
        gate.lock().ok()?.recv().ok()?;
        std::fs::read(src).ok()
    }));
    let ctx = context();
    let mut seen = Seen::default();
    let mut stage = screen(&json!([media(&fixture("red.png"))]));
    pass(&ctx, &mut stage, &kit, &mut seen);
    assert_eq!(stage.loading(), 1);
    assert!(seen.made.is_empty());
    let waiting = rect(&stage, "chart");
    open.send(()).unwrap();
    settle(&ctx, &mut stage, &kit, &mut seen);
    assert_eq!(seen.made.len(), 1);
    assert_eq!(rect(&stage, "chart"), waiting);
}

#[test]
fn a_bad_file_or_no_bytes_draws_todays_labels_and_makes_no_texture() {
    let blocks = |src: &str| {
        json!([
            media(src),
            {"type": "images", "id": "shots", "items": [{"src": src, "alt": "the shot"}]},
            {"type": "message", "id": "m", "role": "agent", "name": "Ann",
             "files": [{"name": "shot.png", "src": src, "tap": {"url": src}}]},
            {"type": "choice", "id": "c", "action": "pick", "options": [{"value": "a", "label": "Tile", "src": src}]}
        ])
    };
    let today = {
        let mut stage = screen(&blocks("x.png"));
        settle(&context(), &mut stage, &Kit::default(), &mut Seen::default())
    };
    for kit in [files(), Kit::default().pictures(Pictures::new(|_| None))] {
        let ctx = context();
        let mut seen = Seen::default();
        let mut stage = screen(&blocks(&fixture("bad.png")));
        settle(&ctx, &mut stage, &kit, &mut seen);
        let out = pass(&ctx, &mut stage, &kit, &mut seen);
        assert_eq!(stage.loading(), 0);
        assert!(seen.made.is_empty());
        let want: Vec<_> = names(&today).into_iter().filter(|n| !n.contains("x.png")).collect();
        let got: Vec<_> = names(&out).into_iter().filter(|n| !n.contains("bad.png")).collect();
        assert_eq!(got, want);
        for n in ["a chart", "the shot", "shot.png", "Tile"] {
            assert!(got.contains(&n.to_owned()), "{n} in {got:?}");
        }
    }
}

#[test]
fn a_kit_without_pictures_never_loads() {
    let mut stage = screen(&json!([media("/media/a.png")]));
    let mut seen = Seen::default();
    pass(&context(), &mut stage, &Kit::default(), &mut seen);
    assert_eq!(stage.loading(), 0);
    assert!(seen.made.is_empty());
}

#[test]
fn a_second_draw_and_a_second_stage_with_a_clone_of_the_kit_hit_the_cache() {
    let (p, calls) = counted(|src| std::fs::read(src).ok());
    let kit = Kit::default().pictures(p);
    let ctx = context();
    let mut seen = Seen::default();
    let red = fixture("red.png");
    let two = json!([
        {"type": "images", "id": "a", "items": [{"src": red, "alt": "one"}]},
        {"type": "images", "id": "b", "items": [{"src": red, "alt": "two"}]}
    ]);
    let mut stage = screen(&two);
    settle(&ctx, &mut stage, &kit, &mut seen);
    for _ in 0..10 {
        pass(&ctx, &mut stage, &kit, &mut seen);
    }
    let mut other = screen(&two);
    let out = pass(&ctx, &mut other, &kit.clone(), &mut seen);
    assert_eq!(other.loading(), 0);
    assert!(names(&out).contains(&"two".to_owned()));
    assert_eq!(calls.load(Ordering::SeqCst), 1);
    assert_eq!(seen.made.len(), 1);
}

#[test]
fn two_kits_with_different_fetches_in_one_context_never_share_a_picture() {
    let (first, one) = counted(|src| std::fs::read(src).ok());
    let (second, two) = counted(|_| None);
    let (a, b) = (Kit::default().pictures(first), Kit::default().pictures(second));
    let ctx = context();
    let mut seen = Seen::default();
    let red = fixture("red.png");
    let mut stage = screen(&json!([media(&red)]));
    let drew = settle(&ctx, &mut stage, &a, &mut seen);
    let mut other = screen(&json!([media(&red)]));
    let fell = settle(&ctx, &mut other, &b, &mut seen);
    assert_eq!(seen.made.len(), 1);
    assert_eq!((one.load(Ordering::SeqCst), two.load(Ordering::SeqCst)), (1, 1));
    assert_eq!(pictured(&drew), vec!["a chart".to_owned()]);
    assert_eq!(pictured(&fell), Vec::<String>::new());
    assert!(names(&fell).contains(&"a chart".to_owned()));
}

#[test]
fn over_the_budget_the_unseen_picture_goes_and_comes_back_by_a_second_fetch() {
    let (p, calls) = counted(|src| std::fs::read(src).ok());
    let kit = Kit::default().pictures(p.budget(8 * 8 * 4));
    let ctx = context();
    let mut seen = Seen::default();
    let (red, jpg) = (fixture("red.png"), fixture("red.jpg"));
    let mut stage = screen(&json!([media(&red)]));
    settle(&ctx, &mut stage, &kit, &mut seen);
    let first = seen.made[0].0;
    stage.set(Some(
        &serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [media(&jpg)]})).unwrap(),
    ));
    settle(&ctx, &mut stage, &kit, &mut seen);
    for _ in 0..3 {
        pass(&ctx, &mut stage, &kit, &mut seen);
    }
    assert!(seen.freed.contains(&first), "{:?}", seen.freed);
    stage.set(Some(
        &serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [media(&red)]})).unwrap(),
    ));
    settle(&ctx, &mut stage, &kit, &mut seen);
    assert_eq!(calls.load(Ordering::SeqCst), 3);
}

#[test]
fn two_pictures_on_one_screen_over_the_budget_both_stay() {
    let (p, calls) = counted(|src| std::fs::read(src).ok());
    let kit = Kit::default().pictures(p.budget(8 * 8 * 4));
    let ctx = context();
    let mut seen = Seen::default();
    let both = json!([{"type": "images", "id": "shots", "items": [
        {"src": fixture("red.png"), "alt": "one"}, {"src": fixture("red.webp"), "alt": "two"}
    ]}]);
    let mut stage = screen(&both);
    settle(&ctx, &mut stage, &kit, &mut seen);
    for _ in 0..5 {
        pass(&ctx, &mut stage, &kit, &mut seen);
    }
    assert_eq!(seen.made.len(), 2);
    assert!(seen.freed.is_empty(), "{:?}", seen.freed);
    assert_eq!(calls.load(Ordering::SeqCst), 2);
}

#[test]
fn a_failed_picture_is_tried_again_once_it_leaves_the_screen_and_comes_back() {
    let (p, calls) = counted({
        let tries = AtomicUsize::new(0);
        move |src| {
            (tries.fetch_add(1, Ordering::SeqCst) > 0)
                .then(|| std::fs::read(src).ok())
                .flatten()
        }
    });
    let kit = Kit::default().pictures(p);
    let ctx = context();
    let mut seen = Seen::default();
    let red = fixture("red.png");
    let mut stage = screen(&json!([media(&red)]));
    settle(&ctx, &mut stage, &kit, &mut seen);
    pass(&ctx, &mut stage, &kit, &mut seen);
    assert!(seen.made.is_empty());
    stage.set(Some(
        &serde_json::from_value(json!({"type": "screen", "id": "s"})).unwrap(),
    ));
    pass(&ctx, &mut stage, &kit, &mut seen);
    stage.set(Some(
        &serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": [media(&red)]})).unwrap(),
    ));
    settle(&ctx, &mut stage, &kit, &mut seen);
    assert_eq!(calls.load(Ordering::SeqCst), 2);
    assert_eq!(seen.made.len(), 1);
}

#[test]
fn an_images_item_draws_its_caption_under_its_thumbnail_and_its_badge_on_the_thumbnails_top_corner() {
    let ctx = context();
    let mut seen = Seen::default();
    let item =
        json!({"src": fixture("red.png"), "alt": "a", "caption": "before", "badge": {"text": "✎ 4", "tone": "warn"}});
    let mut stage = screen(&json!([{"type": "images", "id": "shots", "items": [item]}]));
    let out = settle(&ctx, &mut stage, &files(), &mut seen);
    let nodes = &out.platform_output.accesskit_update.as_ref().unwrap().nodes;
    let at = |role: Role, text: &str| {
        nodes
            .iter()
            .find(|(_, n)| n.role() == role && (n.label() == Some(text) || n.value() == Some(text)))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{text} not drawn: {:?}", names(&out)))
    };
    let (thumb, caption) = (at(Role::Image, "a"), at(Role::Label, "before"));
    let badge = at(Role::Label, "✎ 4");
    assert!(caption.y0 >= thumb.y1, "caption {caption:?} not under {thumb:?}");
    assert!(
        caption.x0 >= thumb.x0 && caption.x1 <= thumb.x1 + 1.0,
        "caption {caption:?} wider than {thumb:?}"
    );
    assert!(
        (badge.y0 - thumb.y0).abs() < 1.0 && (badge.x1 - thumb.x1).abs() < 1.0,
        "badge {badge:?} off {thumb:?}'s top corner"
    );
}
