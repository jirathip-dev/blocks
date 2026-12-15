use blocks::{site, Built, Mood, Pose};
use serde_json::{json, Value};

fn html(b: &Value) -> String {
    site::fragment(&Built::new(b.clone()), "/act")
}

fn poses() -> Value {
    let at = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/mood/poses.json");
    serde_json::from_str(&std::fs::read_to_string(at).unwrap()).unwrap()
}

fn close(p: Pose, want: &Value, said: &str) {
    let w = |i: usize| want[i].as_f64().unwrap();
    assert!(
        (p.turn - w(1)).abs() < 1e-3 && (p.lift - w(2)).abs() < 1e-3,
        "{said} at {}: {p:?} not {want}",
        w(0)
    );
}

#[test]
fn each_mood_draws_the_fixtures_sampled_poses_that_swift_draws_too() {
    let all = poses();
    for (name, samples) in all["moods"].as_object().unwrap() {
        let mood: Mood = serde_json::from_value(json!(name)).unwrap();
        for s in samples.as_array().unwrap() {
            close(mood.pose(s[0].as_f64().unwrap(), |t| t), s, name);
        }
    }
    let change = &all["change"];
    let was = Pose {
        turn: change["was"][0].as_f64().unwrap(),
        lift: change["was"][1].as_f64().unwrap(),
    };
    for s in change["poses"].as_array().unwrap() {
        close(
            Mood::Busy.after(was, s[0].as_f64().unwrap(), |t| t),
            s,
            "a change to busy",
        );
    }
}

fn near(p: Pose, turn: f64, lift: f64) -> bool {
    (p.turn - turn).abs() < 1e-6 && (p.lift - lift).abs() < 1e-6
}

#[test]
fn curious_tilts_busy_pecks_happy_hops_once_needs_you_wiggles_and_idle_rests() {
    let line = |t: f64| t;
    assert!(near(Mood::Curious.pose(5.0, line), -10.0, -0.25));
    assert!(near(Mood::Busy.pose(1.0, line), 16.0, 0.5));
    assert!(near(Mood::Busy.pose(9.0, line), 16.0, 0.5), "busy loops");
    assert!(near(Mood::Happy.pose(3.0, line), 0.0, -1.0));
    assert!(
        near(Mood::Happy.pose(60.0, line), 0.0, 0.0),
        "happy hops once, then rests"
    );
    assert!(!Mood::Happy.moves(6.0) && Mood::Happy.moves(5.9) && Mood::Busy.moves(600.0));
    assert!(near(Mood::NeedsYou.pose(1.6, line), 6.0, 0.0));
    assert!(near(Mood::Idle.pose(3.0, line), 0.0, 0.0) && !Mood::Idle.moves(0.0));
    assert!(
        near(Mood::Busy.after(Pose { turn: -10.0, lift: 0.0 }, 1.0, line), -5.0, 0.0),
        "a change eases back first"
    );
}

#[test]
fn a_site_marks_each_face_with_its_mood_and_ships_the_motion_in_blocks_css_so_it_needs_no_css_of_its_own() {
    let bird = html(
        &json!({"type": "message", "id": "m", "role": "agent", "name": "Pip", "avatar": "media/pip.svg", "mood": "happy"}),
    );
    assert!(
        bird.contains("<img class=\"mav b-message__avatar\" src=\"media/pip.svg\" alt=\"\" aria-hidden=\"true\" data-mood=\"happy\">"),
        "{bird}"
    );
    let flock = html(
        &json!({"type": "row", "id": "f", "title": "Flock", "figure": {"avatars": [{"name": "Wren", "mood": "curious"}]}}),
    );
    assert!(
        flock.contains(
            "<span class=\"b-avatar\" aria-hidden=\"true\" style=\"--who:var(--cat-4)\" data-mood=\"curious\">W</span>"
        ),
        "{flock}"
    );
    let nori = html(&json!({"type": "message", "id": "n", "role": "agent", "name": "Nori", "mood": "needs-you"}));
    assert!(
        nori.contains("<span class=\"mn b-message__name\">Nori<span class=\"b-sr\">, needs you</span></span>"),
        "{nori}"
    );
    let css = blocks::web::CSS;
    for m in ["curious", "busy", "happy", "needs-you"] {
        assert!(
            css.contains(&format!("[data-mood={m}]{{--m:mood-{m};")) && css.contains(&format!("@keyframes mood-{m}{{")),
            "{m}"
        );
    }
    assert!(css.contains("reduce){:is(.mav,.gav,.b-avatar)[data-mood]{animation:none}"));
}
