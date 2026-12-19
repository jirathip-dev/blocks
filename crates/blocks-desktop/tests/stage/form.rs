use crate::support::labels;
use blocks_desktop::{Desktop, Kit, Stage};
use egui::epaint::Shape;

#[test]
fn a_typed_secret_stays_out_of_the_accessible_text_and_the_state_while_a_typed_text_lands_in_state() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let form = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who"},
        {"type": "secret", "name": "key", "label": "Key"}
    ]});
    stage.set(Some(&serde_json::from_value(form).unwrap()));
    let mut run = |events: Vec<egui::Event>| {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        let update = out.platform_output.accesskit_update.unwrap();
        (stage.drawn().unwrap().hits.clone(), stage.state().clone(), update)
    };
    let (hits, ..) = run(vec![]);
    let mut seen = vec![];
    for (name, text) in [("who", "Ada"), ("key", "hunter2-secret")] {
        let [x, y, w, h] = hits[name].field.unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
        let pos = egui::pos2(mid(x, w), mid(y, h));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        run(vec![egui::Event::PointerMoved(pos), press(true)]);
        run(vec![press(false)]);
        run(vec![egui::Event::Text(text.into())]);
        seen.push(run(vec![]));
    }
    let (_, last, update) = seen.pop().unwrap();
    assert_eq!(last["who"], blocks_core::expr::Lit::Str("Ada".into()));
    assert!(!format!("{last:?}").contains("hunter2"), "{last:?}");
    let values = labels(&update);
    assert!(values.iter().any(|v| v == "Ada"), "{values:?}");
    assert!(values.iter().any(|v| v.starts_with('•')), "{values:?}");
    assert!(!format!("{update:?}").contains("hunter2"));
}

#[test]
fn set_merges_new_field_defaults_without_clobbering_existing_edits() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let first = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who", "value": "init"}
    ]});
    stage.set(Some(&serde_json::from_value(first).unwrap()));
    let mut run = |events: Vec<egui::Event>| {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        stage.drawn().unwrap().hits.clone()
    };
    let hits = run(vec![]);
    let [x, y, w, h] = hits["who"].field.unwrap();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
    let pos = egui::pos2(mid(x, w), mid(y, h));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    drop(run(vec![egui::Event::PointerMoved(pos), press(true)]));
    drop(run(vec![press(false)]));
    drop(run(vec![egui::Event::Text("!".into())]));
    drop(run(vec![]));
    let edited = stage.state()["who"].clone();
    assert_ne!(edited, blocks_core::expr::Lit::Str("init".into()));
    let second = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who", "value": "init"},
        {"type": "toggle", "name": "enabled", "label": "Enabled", "value": true}
    ]});
    stage.set(Some(&serde_json::from_value(second).unwrap()));
    assert_eq!(stage.state()["who"], edited);
    assert_eq!(stage.state()["enabled"], blocks_core::expr::Lit::Bool(true));
}

#[test]
fn two_forms_sharing_a_field_name_keep_their_own_edits() {
    let form = |id: &str, notes: &str| {
        serde_json::json!({"type": "form", "id": id, "submit": {"action": "save", "label": "Save"}, "fields": [
            {"type": "text", "name": "notes", "label": "Notes", "value": notes}
        ]})
    };
    let mut d =
        Drive::block(serde_json::json!({"type": "screen", "id": "s", "blocks": [form("a", "one"), form("b", "two")]}));
    let notes = |seen: Vec<String>| {
        let mut shown: Vec<String> = seen
            .into_iter()
            .filter(|v| v.starts_with("one") || v.starts_with("two"))
            .collect();
        shown.sort_unstable();
        shown.dedup();
        shown
    };
    assert_eq!(notes(d.run(vec![])), ["one", "two"]);
    d.click("notes", true);
    let shown = notes(d.typed("!"));
    assert!(shown == ["one!", "two"] || shown == ["one", "two!"], "{shown:?}");
}

#[test]
fn a_fields_optional_badge_draws_beside_its_label() {
    use crate::support::run::run;
    let mut r = run(serde_json::json!({
        "type": "config", "id": "plan", "action": "toggle-plan",
        "fields": [
            {"type": "toggle", "as": "check", "name": "pour", "label": "Pour slab B", "doc": "May 12 – May 14", "badge": {"text": "2 days late", "tone": "bad"}, "value": true},
            {"type": "text", "name": "note", "label": "Note", "badge": {"text": "Docs 1/2", "popover": {"items": [{"text": "Quote", "tone": "ok"}]}}}
        ]
    }));
    assert!(r.has("Pour slab B") && r.has("2 days late") && r.has("May 12 – May 14"));
    assert!(r.has("Note") && r.has("Docs 1/2") && !r.has("Quote"));
    r.press("Docs 1/2");
    assert!(r.has("Quote"));
}

struct Drive {
    ctx: egui::Context,
    stage: Stage,
    sent: Vec<blocks_core::Action>,
    tree: Option<egui::accesskit::TreeUpdate>,
}

impl Drive {
    fn new(fields: &serde_json::Value) -> Self {
        Self::block(
            serde_json::json!({"type": "form", "id": "f", "submit": {"action": "save", "label": "Save"}, "fields": fields}),
        )
    }

    fn block(block: serde_json::Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(block).unwrap()));
        let mut d = Self {
            ctx,
            stage,
            sent: vec![],
            tree: None,
        };
        d.run(vec![]);
        d
    }

    fn run(&mut self, events: Vec<egui::Event>) -> Vec<String> {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let stage = &mut self.stage;
        let mut got = vec![];
        let mut out = self.ctx.run_ui(input, |ui| got = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        for e in got {
            if let blocks_desktop::Event::Act(a) = e {
                self.sent.push(a);
            }
        }
        let update = out.platform_output.accesskit_update.unwrap();
        let mut seen = labels(&update);
        seen.extend(update.nodes.iter().filter_map(|(_, n)| n.label().map(String::from)));
        self.tree = Some(update);
        seen
    }

    fn press(&mut self, label: &str) {
        let tree = self.tree.as_ref().unwrap();
        let said = |n: &&egui::accesskit::Node| n.label() == Some(label) || n.value() == Some(label);
        let found = tree
            .nodes
            .iter()
            .map(|(_, n)| n)
            .filter(said)
            .find_map(egui::accesskit::Node::bounds);
        let at = found.unwrap_or_else(|| panic!("no {label} in {:?}", labels(tree)));
        let pos = egui::pos2(
            egui::emath::Numeric::from_f64(f64::midpoint(at.x0, at.x1)),
            egui::emath::Numeric::from_f64(f64::midpoint(at.y0, at.y1)),
        );
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        self.run(vec![egui::Event::PointerMoved(pos), press(true)]);
        self.run(vec![press(false)]);
        self.run(vec![]);
    }

    fn click(&mut self, key: &str, field: bool) {
        let hits = &self.stage.drawn().unwrap().hits;
        let hit = hits
            .get(key)
            .unwrap_or_else(|| panic!("{key} {:?}", hits.keys().collect::<Vec<_>>()));
        assert!(
            if field { hit.field.is_some() } else { hit.tap.is_some() },
            "{key} {hits:?}"
        );
        let [x, y, w, h] = if field { hit.field.unwrap() } else { hit.tap.unwrap() };
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
        let pos = egui::pos2(mid(x, w), mid(y, h));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        self.run(vec![egui::Event::PointerMoved(pos), press(true)]);
        self.run(vec![press(false)]);
        self.run(vec![]);
    }

    fn typed(&mut self, text: &str) -> Vec<String> {
        self.run(vec![egui::Event::Text(text.into())]);
        self.run(vec![])
    }

    fn key(&mut self, key: egui::Key) -> Vec<String> {
        let at = |pressed| egui::Event::Key {
            key,
            physical_key: None,
            pressed,
            repeat: false,
            modifiers: egui::Modifiers::NONE,
        };
        self.run(vec![at(true), at(false)]);
        self.run(vec![])
    }

    fn save(&mut self) -> serde_json::Value {
        self.click("f", false);
        let a = self.sent.iter().rev().find(|a| a.action == "save").unwrap();
        serde_json::Value::Object(a.values.clone())
    }
}

#[test]
fn a_multi_picker_filters_as_typed_picks_by_key_creates_and_sends_the_list() {
    let mut d = Drive::new(
        &serde_json::json!([{"type": "picker", "name": "crew", "label": "Crew", "multi": true, "create": true,
        "options": ["Anong", "Niran", "Somchai", "Ploy"], "values": ["Anong"]}]),
    );
    d.click("crew", true);
    let seen = d.typed("Ni");
    assert!(
        seen.iter().any(|v| v == "Niran") && seen.iter().all(|v| v != "Somchai"),
        "{seen:?}"
    );
    assert!(seen.iter().any(|v| v == "Remove Anong"), "{seen:?}");
    d.key(egui::Key::Enter);
    d.typed("o");
    d.key(egui::Key::ArrowDown);
    d.key(egui::Key::Enter);
    let seen = d.typed("Zed");
    assert!(seen.iter().any(|v| v == "Add “Zed”"), "{seen:?}");
    d.key(egui::Key::Enter);
    assert_eq!(d.save(), serde_json::json!({"crew": ["Anong", "Niran", "Ploy", "Zed"]}));
}

#[test]
fn a_searchable_picker_picks_the_row_the_arrow_keys_reach() {
    let mut d = Drive::new(
        &serde_json::json!([{"type": "picker", "name": "site", "label": "Site", "search": true,
        "options": ["Bangkok", "Chiang Mai", "Phuket"]}]),
    );
    d.click("site", true);
    d.key(egui::Key::ArrowDown);
    d.key(egui::Key::ArrowDown);
    d.key(egui::Key::ArrowUp);
    d.key(egui::Key::Enter);
    assert_eq!(d.save(), serde_json::json!({"site": "Chiang Mai"}));
}

#[test]
fn a_picker_query_sends_the_typed_text_as_its_action() {
    let mut d = Drive::new(
        &serde_json::json!([{"type": "picker", "name": "who", "label": "Who", "query": "find-people", "options": []}]),
    );
    d.click("who", true);
    d.typed("an");
    let q = d.sent.iter().find(|a| a.action == "find-people").unwrap();
    assert_eq!(
        serde_json::Value::Object(q.values.clone()),
        serde_json::json!({"who": "an"})
    );
}

#[test]
fn a_currency_field_groups_while_typing_and_sends_the_raw_number() {
    let mut d =
        Drive::new(&serde_json::json!([{"type": "text", "name": "total", "label": "Total", "currency": "THB"}]));
    d.click("total", true);
    let mut seen = vec![];
    for c in ["1", "2", "5", "0", "0", ".", "5"] {
        seen = d.typed(c);
    }
    assert!(seen.iter().any(|v| v == "12,500.5"), "{seen:?}");
    assert_eq!(d.save(), serde_json::json!({"total": 12500.5}));
}

#[test]
fn a_date_range_sends_its_first_and_last_day_as_an_interval() {
    let mut d = Drive::new(&serde_json::json!([{"type": "date", "name": "off", "label": "Days off", "range": true}]));
    d.click("off", true);
    d.typed("2026-12-24");
    d.click("off:to", true);
    d.typed("2026-12-26");
    assert_eq!(d.save(), serde_json::json!({"off": "2026-12-24/2026-12-26"}));
}

#[test]
fn a_number_clamps_what_is_typed_and_its_buttons_step_it_and_grey_at_the_ends() {
    let mut d = Drive::new(
        &serde_json::json!([{"type": "number", "name": "runs", "label": "Runs", "value": 4,
        "min": 1, "max": 16, "suffix": "runs"}]),
    );
    d.click("runs", true);
    d.typed("9");
    d.key(egui::Key::Enter);
    assert_eq!(d.save(), serde_json::json!({"runs": 16}));
    let at_top = d.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n);
    let inc = at_top
        .filter(|n| n.label() == Some("Increase Runs"))
        .map(egui::accesskit::Node::is_disabled)
        .next();
    assert_eq!(inc, Some(true));
    d.press("Decrease Runs");
    d.press("Decrease Runs");
    assert_eq!(d.save(), serde_json::json!({"runs": 14}));
}

#[test]
fn a_cascader_sends_the_whole_path_it_walks_to() {
    let opts = serde_json::json!([{"value": "prod", "label": "Prod", "children": [
        {"value": "blocks", "label": "Blocks", "children": [{"value": "main", "label": "Main"}, {"value": "staging", "label": "Staging"}]},
        {"value": "old", "label": "Old", "disabled": true}]}]);
    let mut d =
        Drive::new(&serde_json::json!([{"type": "cascader", "name": "to", "label": "Target", "options": opts}]));
    d.click("to", true);
    d.press("Prod");
    d.press("Blocks");
    d.press("Staging");
    assert_eq!(d.save(), serde_json::json!({"to": ["prod", "blocks", "staging"]}));
}

#[test]
fn a_range_preset_picks_its_span_from_the_screens_today() {
    let form = serde_json::json!({"type": "form", "id": "f", "submit": {"action": "save", "label": "Save"}, "fields": [
        {"type": "date", "name": "runs", "label": "Runs", "range": true, "presets": ["last-7-days", "yesterday"],
        "min": "2026-12-14"}]});
    let mut d = Drive::block(
        serde_json::json!({"type": "screen", "id": "s", "locale": {"today": "2026-12-14"}, "blocks": [form]}),
    );
    d.press("Pick a day");
    let off = d.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n);
    let yesterday = off
        .filter(|n| n.label() == Some("Yesterday"))
        .map(egui::accesskit::Node::is_disabled)
        .next();
    assert_eq!(yesterday, Some(true));
    d.press("Last 7 days");
    assert_eq!(d.save(), serde_json::json!({"runs": "2026-12-14/2026-12-14"}));
}

fn changed_screen() -> serde_json::Value {
    serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {"type": "row", "id": "r1", "title": "Safety briefing", "changed": true},
            {"type": "row", "id": "r2", "title": "Unchanged row"},
            {
                "type": "form",
                "id": "f",
                "fields": [
                    {"type": "text", "name": "drift", "label": "Drift", "keyboard": "number", "value": "0.008", "default": {"value": "0.005", "label": "company 0.005 %"}},
                    {"type": "picker", "name": "mode", "label": "Mode", "options": ["Auto", "Manual"], "value": "Manual", "default": "Auto"},
                    {"type": "slider", "name": "margin", "label": "Margin", "min": 0, "max": 100, "unit": "%", "value": 30, "default": 15},
                    {"type": "toggle", "name": "safety", "label": "Safety check", "as": "check", "value": true, "changed": true},
                    {"type": "toggle", "name": "shutoff", "label": "Auto shutoff", "value": false, "default": {"value": true, "label": "company on"}},
                    {"type": "text", "name": "steady", "label": "Steady", "value": "same", "default": "same"}
                ]
            }
        ]
    })
}

#[test]
fn changed_row_and_toggles_draw_changed_dot_and_changed_fields_draw_default_notes_and_descriptions() {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(changed_screen()).unwrap()));
    let update = crate::support::pass(&mut stage);
    let shown = labels(&update);
    for want in ["company 0.005 %", "default Auto", "default 15\u{a0}%", "company on"] {
        assert!(shown.iter().any(|l| l == want), "{want} not in {shown:?}");
    }
    assert!(!shown.iter().any(|l| l == "default same"), "{shown:?}");
    let dots: Vec<_> = update
        .nodes
        .iter()
        .filter(|(_, n)| n.role() == egui::accesskit::Role::Image && n.label() == Some("changed"))
        .collect();
    assert_eq!(dots.len(), 3, "row + check toggle + switch toggle dots: {dots:?}");
    let descs: Vec<_> = update.nodes.iter().filter_map(|(_, n)| n.description()).collect();
    for want in [
        "company 0.005 %",
        "default Auto",
        "default 15\u{a0}%",
        "changed",
        "company on",
    ] {
        assert!(descs.contains(&want), "{want} not in {descs:?}");
    }
}

#[test]
fn a_locked_text_holding_a_value_copies_it_and_says_copied_for_a_moment() {
    use crate::support::run::run;
    let link = "https://blocks-ui.pages.dev/s/8f2k";
    let mut r = run(serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "link", "label": "Share link", "enabled": false, "value": link}
    ]}));
    assert!(!r.has("Copied"));
    r.press("Copy");
    assert_eq!(r.copied, [link]);
    assert!(r.has("Copied") && !r.has("Copy"));
    r.pass_at(vec![], 60.0);
    assert!(r.has("Copy") && !r.has("Copied"));
    let r = run(serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "link", "label": "Share link", "enabled": false}
    ]}));
    assert!(!r.has("Copy"));
}

#[test]
fn a_set_secret_holding_a_value_shows_it_masked_reveals_it_and_copies_it() {
    use crate::support::run::run;
    let key = |set: bool, reveal: bool| {
        run(serde_json::json!({"type": "form", "id": "f", "fields": [
            {"type": "secret", "name": "key", "label": "API key", "set": set, "reveal": reveal, "value": "sk-test-4f9a2c"}
        ]}))
    };
    let shown = |r: &crate::support::run::Run| {
        let field = r
            .tree_nodes()
            .into_iter()
            .find(|n| n.role() == egui::accesskit::Role::PasswordInput);
        field.and_then(|n| n.placeholder().map(String::from)).unwrap()
    };
    let mut r = key(true, true);
    assert!(r.has("Show") && r.has("Copy"));
    assert_eq!(shown(&r), "•".repeat(14));
    r.press("Show");
    assert_eq!(shown(&r), "sk-test-4f9a2c");
    assert!(r.has("Hide"));
    r.press("Copy");
    assert_eq!(r.copied, ["sk-test-4f9a2c"]);
    for (set, reveal) in [(false, true), (true, false)] {
        let r = key(set, reveal);
        assert!(!r.has("Show") && !r.has("Copy"));
    }
}

#[test]
fn a_button_or_act_naming_a_form_sends_its_values_and_an_empty_allowed_submit_sends_empty() {
    let decide = |id: &str, form: Option<&str>| serde_json::json!({"type": "button", "id": id, "label": id, "action": "decide", "values": {"decision": id}, "form": form});
    let note = |id: &str, name: &str, submit: serde_json::Value| serde_json::json!({"type": "form", "id": id, "submit": submit, "fields": [{"type": "text", "name": name, "label": name}]});
    let card = serde_json::json!({"type": "card", "id": "po-7", "title": "PO 7",
        "blocks": [note("note-7", "note", serde_json::Value::Null)],
        "buttons": [decide("approve", Some("note-7")), decide("later", None)]});
    let refused = note(
        "no",
        "what",
        serde_json::json!({"action": "refused", "label": "Refused"}),
    );
    let empty = serde_json::json!({"type": "form", "id": "ok",
        "submit": {"action": "done", "label": "Done", "empty": true},
        "beside": {"action": "back", "label": "Back", "values": {"decision": "back"}, "form": "note-7"},
        "fields": [{"type": "text", "name": "why", "label": "why"}]});
    let mut d = Drive::block(serde_json::json!({"type": "screen", "id": "s", "blocks": [card, refused, empty]}));
    d.click("note", true);
    d.typed("late");
    for key in ["approve", "later", "no", "ok", "back"] {
        d.click(key, false);
    }
    let sent: Vec<(&str, serde_json::Value)> = d
        .sent
        .iter()
        .map(|a| (a.action.as_str(), serde_json::Value::Object(a.values.clone())))
        .collect();
    assert_eq!(
        sent,
        [
            ("decide", serde_json::json!({"decision": "approve", "note": "late"})),
            ("decide", serde_json::json!({"decision": "later"})),
            ("done", serde_json::json!({"why": ""})),
            ("back", serde_json::json!({"decision": "back", "note": "late"})),
        ]
    );
}

fn crew_card() -> crate::support::run::Run {
    let crew: serde_json::Value =
        serde_json::from_str(include_str!("../../../../fixtures/blocks/config-crew.json")).unwrap();
    crate::support::run::run(serde_json::json!({
        "type": "card", "id": "crew-card", "title": "Crew",
        "blocks": [crew]
    }))
}

fn group_check(r: &crate::support::run::Run, name: &str) -> (Option<egui::accesskit::Toggled>, egui::accesskit::Rect) {
    let node = r
        .tree_nodes()
        .into_iter()
        .find(|n| n.role() == egui::accesskit::Role::CheckBox && n.label() == Some(name))
        .unwrap_or_else(|| panic!("no checkbox {name}"));
    (node.toggled(), node.bounds().unwrap())
}

fn group_fold(r: &crate::support::run::Run, name: &str) -> (Option<bool>, egui::accesskit::Rect) {
    let node = r
        .tree_nodes()
        .into_iter()
        .find(|n| n.role() == egui::accesskit::Role::Button && n.label() == Some(name))
        .unwrap_or_else(|| panic!("no fold button {name}"));
    (node.is_expanded(), node.bounds().unwrap())
}

#[test]
fn a_config_group_header_tri_state_sends_one_action() {
    use crate::support::run::sent;
    use egui::accesskit::Toggled;

    let mut r = crew_card();
    assert!(r.has("Ann") && r.has("Ben") && r.has("Chai") && !r.has("Dao") && !r.has("Ek") && r.has("Fa"));
    let (a_state, a_box) = group_check(&r, "Team A");
    assert_eq!(a_state, Some(Toggled::Mixed));
    let (b_state, b_box) = group_check(&r, "Team B");
    assert_eq!(b_state, Some(Toggled::True));
    assert_eq!(group_check(&r, "Team C").0, Some(Toggled::False));

    let events = r.click(a_box);
    assert_eq!(
        sent(&events),
        [(
            "crew".into(),
            "toggle-crew".into(),
            serde_json::json!({ "crew_ann": true, "crew_ben": true, "crew_chai": true })
        )]
    );
    assert_eq!(group_check(&r, "Team A").0, Some(Toggled::True));

    let events = r.click(a_box);
    assert_eq!(
        sent(&events),
        [(
            "crew".into(),
            "toggle-crew".into(),
            serde_json::json!({ "crew_ann": false, "crew_ben": false, "crew_chai": false })
        )]
    );
    assert_eq!(group_check(&r, "Team A").0, Some(Toggled::False));

    let events = r.click(b_box);
    assert_eq!(
        sent(&events),
        [(
            "crew".into(),
            "toggle-crew".into(),
            serde_json::json!({ "crew_dao": false, "crew_ek": false })
        )]
    );
    assert_eq!(group_check(&r, "Team B").0, Some(Toggled::False));
}

#[test]
fn a_config_group_fold_button_sends_fold() {
    use crate::support::run::sent;

    let mut r = crew_card();
    let (a_open, a_fold) = group_fold(&r, "Team A");
    assert_eq!(a_open, Some(true));
    let events = r.click(a_fold);
    assert_eq!(
        sent(&events),
        [(
            "crew".into(),
            "fold".into(),
            serde_json::json!({ "group": "team-a", "open": false })
        )]
    );

    let (b_open, b_fold) = group_fold(&r, "Team B");
    assert_eq!(b_open, Some(false));
    let events = r.click(b_fold);
    assert_eq!(
        sent(&events),
        [(
            "crew".into(),
            "fold".into(),
            serde_json::json!({ "group": "team-b", "open": true })
        )]
    );
}

#[test]
fn a_code_field_takes_digits_fills_from_paste_and_submits_once_full() {
    let empty: [blocks_core::Action; 0] = [];
    let prefilled = Drive::new(&serde_json::json!([
        {"type": "text", "name": "code", "label": "Pairing code", "code": 6, "value": "482913"}
    ]));
    assert_eq!(prefilled.sent, empty);

    let mut typed = Drive::new(&serde_json::json!([
        {"type": "text", "name": "code", "label": "Pairing code", "code": 6}
    ]));
    typed.click("code", true);
    typed.typed("0a4b8");
    assert_eq!(typed.stage.state()["code"], blocks_core::expr::Lit::Str("048".into()));
    assert_eq!(typed.sent, empty);
    typed.typed("291");
    assert_eq!(typed.sent.len(), 1);
    assert_eq!(typed.sent[0].action, "save");
    assert_eq!(typed.sent[0].values.get("code"), Some(&serde_json::json!("048291")));
    typed.typed("9");
    assert_eq!(typed.sent.len(), 1);

    let mut pasted = Drive::new(&serde_json::json!([
        {"type": "text", "name": "code", "label": "Pairing code", "code": 6}
    ]));
    pasted.click("code", true);
    pasted.typed("12");
    assert_eq!(pasted.sent, empty);
    pasted.run(vec![egui::Event::Paste("482-913".into())]);
    pasted.run(vec![]);
    assert_eq!(pasted.sent.len(), 1);
    assert_eq!(pasted.sent[0].action, "save");
    assert_eq!(pasted.sent[0].values.get("code"), Some(&serde_json::json!("482913")));

    let mut gated = Drive::block(serde_json::json!({
        "type": "form",
        "id": "f",
        "enabled": {"eq": [{"len": {"get": "code"}}, 6]},
        "submit": {"action": "pair", "label": "Pair"},
        "fields": [{"type": "text", "name": "code", "label": "Pairing code", "code": 6}]
    }));
    gated.click("code", true);
    gated.typed("482913");
    assert_eq!(gated.sent.len(), 1);
    assert_eq!(gated.sent[0].action, "pair");
    assert_eq!(gated.sent[0].values.get("code"), Some(&serde_json::json!("482913")));

    let mut live = Drive::block(serde_json::json!({
        "type": "form",
        "id": "f",
        "action": "pair",
        "fields": [
            {"type": "text", "name": "code", "label": "Pairing code", "code": 6},
            {"type": "text", "name": "other", "label": "Other"}
        ]
    }));
    live.click("code", true);
    live.typed("123");
    live.click("other", true);
    assert_eq!(live.sent, empty);
    live.click("code", true);
    live.typed("456");
    assert_eq!(live.sent.len(), 1);
    assert_eq!(live.sent[0].action, "pair");
    assert_eq!(live.sent[0].values.get("code"), Some(&serde_json::json!("123456")));
}

#[test]
fn a_picker_with_eight_options_draws_a_search_box_unless_opted_out_or_segmented() {
    let opts = |n: usize| (1..=n).map(|i| format!("opt-{i}")).collect::<Vec<_>>();
    let has_search = |field: serde_json::Value| {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        let form = serde_json::json!({"type": "form", "id": "f", "action": "save", "fields": [field]});
        stage.set(Some(&serde_json::from_value(form).unwrap()));
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        let update = out.platform_output.accesskit_update.unwrap();
        update
            .nodes
            .iter()
            .any(|(_, n)| n.role() == egui::accesskit::Role::TextInput)
    };
    assert!(has_search(
        serde_json::json!({"type": "picker", "name": "p", "options": opts(8)})
    ));
    assert!(!has_search(
        serde_json::json!({"type": "picker", "name": "p", "options": opts(8), "search": false})
    ));
    assert!(!has_search(
        serde_json::json!({"type": "picker", "name": "p", "options": opts(7)})
    ));
    assert!(!has_search(
        serde_json::json!({"type": "picker", "name": "p", "as": "segmented", "options": opts(4)})
    ));
}

#[test]
fn a_filled_look_quiets_resting_input_borders_and_keeps_hover_and_focus_strokes() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../site/looks.json");
    let all: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let widgets = |look: &str| {
        let ctx = egui::Context::default();
        blocks_desktop::Look {
            style: Some(serde_json::from_value(all[look]["style"].clone()).unwrap()),
            ..blocks_desktop::Look::default()
        }
        .apply(&ctx);
        ctx.style_of(egui::Theme::Light).visuals.widgets.clone()
    };
    let fill = widgets("clean");
    assert_eq!(fill.inactive.bg_stroke, egui::Stroke::NONE);
    assert!(fill.hovered.bg_stroke.width > 0.0 && fill.active.bg_stroke.width > 0.0);
    assert!(widgets("default").inactive.bg_stroke.width > 0.0);
}

fn ink(s: &Shape, needle: &str) -> Option<egui::Rect> {
    match s {
        Shape::Vec(v) => v.iter().find_map(|x| ink(x, needle)),
        Shape::Text(t) if t.galley.text().contains(needle) => {
            Some(egui::Rect::from_min_size(t.pos, t.galley.rect.size()))
        }
        _ => None,
    }
}

#[test]
fn search_reserves_the_lens_gutter_for_hints_and_values() {
    for inputs in ["outlined", "filled", "minimal"] {
        let profile = serde_json::from_value(serde_json::json!({"inputs":inputs})).unwrap();
        let kit = Kit::default().desktop(Desktop::default().presentation(profile));
        for value in ["", "Query"] {
            let screen = serde_json::json!({"type":"screen","blocks":[{"type":"form","id":"find","fields":[{"type":"search","name":"q","placeholder":"Search","value":value}],"action":"find"}]});
            let mut stage = Stage::default();
            stage.set(Some(&serde_json::from_value(screen).unwrap()));
            let input = egui::RawInput {
                screen_rect: Some(egui::Rect::from_min_max(egui::pos2(0.0, 0.0), egui::pos2(390.0, 844.0))),
                ..Default::default()
            };
            let mut out = egui::Context::default().run_ui(input, |ui| {
                stage.show(ui, &kit, 0.0);
            });
            out.textures_delta.clear();
            let needle = if value.is_empty() { "Search" } else { value };
            let text = out.shapes.iter().find_map(|s| ink(&s.shape, needle)).unwrap();
            let lens = out
                .shapes
                .iter()
                .find_map(|s| match &s.shape {
                    Shape::Circle(c) if (c.radius - 4.5).abs() < 0.01 => Some(c.center),
                    _ => None,
                })
                .unwrap();
            assert!(text.left() >= lens.x + 12.0, "{inputs}: {text:?}");
        }
    }
}
