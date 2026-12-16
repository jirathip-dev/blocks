use serde_json::Value;

use crate::guard;
use blocks_core::layout::Layout;
use blocks_core::{tree, Answer, Block, Built, Op, Screen};

/// A screen under test, read as web's `tree.ts` reads it.
pub struct Tree(Built);

/// One block of a `Tree`, found by its id.
pub struct Has<'a> {
    id: &'a str,
    block: &'a Value,
}

/// An app's answer to an action, under test.
pub struct Answered<'a>(&'a Answer);

/// The screen a server built, as a test reads it.
pub fn tree(screen: &Screen) -> Tree {
    Tree(Built::of(screen))
}

/// The answer an app gave an action, as a test reads it.
pub fn answer(answer: &Answer) -> Answered<'_> {
    Answered(answer)
}

/// Passes when every screen path in `layout` returns a valid `Screen` and declares every capability its blocks require.
#[track_caller]
pub fn assert_layout_routes<F: FnMut(&str) -> Value>(layout: &Layout, mut fetch: F) {
    let mut faults = Vec::new();
    for screen in layout.screens() {
        let value = fetch(&screen.path);
        if let Err(list) = layout.validate_screen(&screen.path, &value) {
            faults.extend(list.iter().map(ToString::to_string));
        }
        if value.get("type").and_then(Value::as_str) == Some("screen") {
            match Block::read("screen", value.clone()) {
                Err(err) => faults.push(format!("{}: invalid screen: {err}", screen.path)),
                Ok(_) => {
                    for fault in Built::new(value).check(&[]) {
                        if !matches!(fault, blocks_core::Fault::Unknown { .. }) {
                            faults.push(format!("{}: invalid screen: {fault:?}", screen.path));
                        }
                    }
                }
            }
        }
    }
    assert!(
        faults.is_empty(),
        "layout routes failed ({}):\n{}",
        faults.len(),
        faults.join("\n")
    );
}

fn blocks<'a>(v: &'a Value, out: &mut Vec<&'a Value>) {
    match v {
        Value::Object(o) => {
            if o.get("type").is_some_and(Value::is_string) {
                out.push(v);
            }
            o.values().for_each(|x| blocks(x, out));
        }
        Value::Array(a) => a.iter().for_each(|x| blocks(x, out)),
        _ => {}
    }
}

fn json<T: serde::Serialize + ?Sized>(v: &T) -> String {
    serde_json::to_string(v).unwrap_or_default()
}

impl Tree {
    /// The block with id `id`; fails naming the id and every id the screen has.
    #[track_caller]
    pub fn has<'a>(&'a self, id: &'a str) -> Has<'a> {
        let mut all = vec![];
        blocks(self.0.value(), &mut all);
        let found = all
            .iter()
            .copied()
            .find(|b| b.get("id").and_then(Value::as_str) == Some(id));
        let ids: Vec<&str> = all.iter().filter_map(|b| b.get("id").and_then(Value::as_str)).collect();
        assert!(found.is_some(), "no block #{id}; found {}", ids.join(", "));
        Has {
            id,
            block: found.unwrap_or(&Value::Null),
        }
    }

    /// Passes when the guard sees nothing on the screen, given the app's own kinds; fails listing each finding.
    #[track_caller]
    pub fn gate(&self, app: &[&str]) -> &Self {
        let seen = guard::lint(&self.0, app);
        let lines: Vec<String> = seen
            .iter()
            .map(|s| {
                let fix = guard::rule(&s.rule).map_or("", |r| r.fix);
                let at = if s.at.is_empty() {
                    String::new()
                } else {
                    format!(" at {}", s.at)
                };
                format!("{}{at}: {} (fix: {fix})", s.rule, s.detail)
            })
            .collect();
        assert!(lines.is_empty(), "guard found {}:\n{}", lines.len(), lines.join("\n"));
        self
    }
}

impl Has<'_> {
    /// Passes when the block is of kind `kind`.
    #[track_caller]
    pub fn kind(&self, kind: &str) -> &Self {
        let got = self.block.get("type").and_then(Value::as_str).unwrap_or_default();
        assert!(got == kind, "#{}: a {got}, expected a {kind}", self.id);
        self
    }

    /// Passes when the block's `field` is `want`.
    #[track_caller]
    pub fn value(&self, field: &str, want: impl Into<Value>) -> &Self {
        let want = want.into();
        let got = self.block.get(field).map_or_else(|| "nothing".into(), json);
        assert!(
            self.block.get(field) == Some(&want),
            "#{}: {field} is {got}, expected {want}",
            self.id
        );
        self
    }

    /// Passes when every renderer draws the block with role `role`, as `tree.ts`'s `role`.
    #[track_caller]
    pub fn role(&self, role: &str) -> &Self {
        let (got, _) = tree::a11y(self.block);
        assert!(got == role, "#{}: role {got}, expected {role}", self.id);
        self
    }

    /// Passes when every renderer names the block `name`, as `tree.ts`'s `named`.
    #[track_caller]
    pub fn named(&self, name: &str) -> &Self {
        let (_, got) = tree::a11y(self.block);
        assert!(got == name, "#{}: named \"{got}\", expected \"{name}\"", self.id);
        self
    }
}

impl Answered<'_> {
    /// Passes when the answer's ops are `want`, in order.
    #[track_caller]
    pub fn ops(&self, want: &[Op]) -> &Self {
        assert!(
            self.0.ops == want,
            "ops are {}, expected {}",
            json(&self.0.ops),
            json(want)
        );
        self
    }

    /// Passes when the answer shows a toast titled `title`.
    #[track_caller]
    pub fn toast(&self, title: &str) -> &Self {
        let got = self.0.toast.as_ref().map(|t| t.title.as_str());
        assert!(got == Some(title), "toast is {}, expected \"{title}\"", json(&got));
        self
    }
}

#[cfg(test)]
mod tests {
    use super::{answer, tree};
    use blocks_core::{Answer, Block, Screen, Text, Toast};

    fn screen() -> Screen {
        let hi = Text::new().id("hi").markdown("Hello");
        Screen::new()
            .id("home")
            .title("Home")
            .blocks(vec![Block::Text(Box::new(hi))])
    }

    fn fails(f: impl FnOnce() + std::panic::UnwindSafe) -> String {
        match std::panic::catch_unwind(f) {
            Err(e) => e.downcast_ref::<String>().cloned().unwrap_or_default(),
            Ok(()) => String::new(),
        }
    }

    #[test]
    fn a_missing_id_names_it_and_the_ids_found() {
        let msg = fails(|| {
            tree(&screen()).has("bye");
        });
        assert_eq!(msg, "no block #bye; found home, hi");
    }

    #[test]
    fn a_wrong_kind_value_role_or_name_shows_what_was_found() {
        let t = tree(&screen());
        let b = t.has("hi");
        assert_eq!(
            fails(|| {
                b.kind("button");
            }),
            "#hi: a text, expected a button"
        );
        assert_eq!(
            fails(|| {
                b.value("markdown", "Bye");
            }),
            "#hi: markdown is \"Hello\", expected \"Bye\""
        );
        assert_eq!(
            fails(|| {
                b.value("size", 2);
            }),
            "#hi: size is nothing, expected 2"
        );
        assert_eq!(
            fails(|| {
                b.role("button");
            }),
            "#hi: role group, expected button"
        );
        assert_eq!(
            fails(|| {
                b.named("Bye");
            }),
            "#hi: named \"hi\", expected \"Bye\""
        );
    }

    #[test]
    fn a_wrong_answer_shows_the_ops_and_toast_found() {
        let a = Answer {
            toast: Some(Toast::new("Saved")),
            ..Answer::default()
        };
        assert_eq!(
            fails(|| {
                answer(&a).ops(&[blocks_core::Op::Remove { id: "hi".into() }]);
            }),
            "ops are [], expected [{\"op\":\"remove\",\"id\":\"hi\"}]"
        );
        assert_eq!(
            fails(|| {
                answer(&a).toast("Gone");
            }),
            "toast is \"Saved\", expected \"Gone\""
        );
        assert_eq!(
            fails(|| {
                answer(&Answer::default()).toast("Gone");
            }),
            "toast is null, expected \"Gone\""
        );
    }

    #[test]
    fn gate_lists_each_finding() {
        let twice = Text::new().id("hi").markdown("Again");
        let mut s = screen();
        s.blocks.get_or_insert_with(Vec::new).push(Block::Text(Box::new(twice)));
        let msg = fails(|| {
            tree(&s).gate(&[]);
        });
        let fix = "Build the block with its typed constructor; `Built::check` must return nothing.";
        let twice = r#"Twice { id: "hi", at: ["/blocks/0", "/blocks/1"] }"#;
        assert_eq!(msg, format!("guard found 1:\nlint/fault: {twice} (fix: {fix})"));
        assert!(msg.contains("#hi") || msg.contains("hi"), "{msg}");
    }

    fn layout_with(caps: &str) -> Result<blocks_core::layout::Layout, blocks_core::layout::Broken> {
        let json = format!(
            r#"{{
                "format": 1,
                "capabilities": [{caps}],
                "root": {{
                    "type": "nav",
                    "slots": {{
                        "main": [{{ "type": "screen", "id": "home", "source": "api", "path": "/screens/home" }}]
                    }}
                }}
            }}"#
        );
        let contract = blocks_core::layout::Contract {
            components: &[],
            locked: &[],
        };
        blocks_core::layout::check(&json, &contract)
    }

    #[test]
    fn assert_layout_routes_accepts_valid_screens_and_declared_capabilities() -> Result<(), blocks_core::layout::Broken>
    {
        let layout = layout_with(r#""file""#)?;
        let s = Screen::new()
            .id("home")
            .title("Home")
            .blocks(vec![Block::Composer(Box::new(blocks_core::Composer::new("send")))]);
        let payload = blocks_core::Built::of(&s).value().clone();
        super::assert_layout_routes(&layout, |path| {
            assert_eq!(path, "/screens/home");
            payload.clone()
        });
        Ok(())
    }

    #[test]
    fn assert_layout_routes_rejects_array_modal_bad_screen_and_missing_capability(
    ) -> Result<(), blocks_core::layout::Broken> {
        let layout = layout_with("")?;
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| serde_json::Value::Array(vec![]));
        });
        assert!(msg.contains("/screens/home") && msg.contains("array"), "{msg}");

        let modal = serde_json::from_str::<serde_json::Value>(r#"{"type":"modal","id":"m"}"#).unwrap_or_default();
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| modal.clone());
        });
        assert!(msg.contains("/screens/home") && msg.contains("modal"), "{msg}");

        let bad_screen =
            serde_json::from_str::<serde_json::Value>(r#"{"type":"screen","blocks":"nope"}"#).unwrap_or_default();
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| bad_screen.clone());
        });
        assert!(msg.contains("/screens/home") && msg.contains("invalid screen"), "{msg}");

        let bad_inner = serde_json::from_str::<serde_json::Value>(
            r#"{"type":"screen","blocks":[{"type":"composer","action":123}]}"#,
        )
        .unwrap_or_default();
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| bad_inner.clone());
        });
        assert!(msg.contains("/screens/home") && msg.contains("invalid screen"), "{msg}");

        let dup_ids = serde_json::from_str::<serde_json::Value>(
            r#"{"type":"screen","id":"home","blocks":[{"type":"text","id":"t","markdown":"a"},{"type":"text","id":"t","markdown":"b"}]}"#,
        )
        .unwrap_or_default();
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| dup_ids.clone());
        });
        assert!(msg.contains("/screens/home") && msg.contains("Twice"), "{msg}");

        let app_block = serde_json::from_str::<serde_json::Value>(
            r#"{"type":"screen","id":"home","title":"Home","blocks":[{"type":"custom_widget","id":"w","fallback":{"title":"W"}}]}"#,
        )
        .unwrap_or_default();
        super::assert_layout_routes(&layout, |_| app_block.clone());

        let s = Screen::new()
            .id("home")
            .title("Home")
            .blocks(vec![Block::Composer(Box::new(blocks_core::Composer::new("send")))]);
        let payload = blocks_core::Built::of(&s).value().clone();
        let msg = fails(|| {
            super::assert_layout_routes(&layout, |_| payload.clone());
        });
        assert!(
            msg.contains("/screens/home") && msg.contains("file") && msg.contains("composer"),
            "{msg}"
        );
        Ok(())
    }
}
