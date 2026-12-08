use crate::kind::{Block, Choice, ChoiceOption, Fields};

listed! { 12: #[doc = "The choice kind's chips under their older name: write `choice` with its `name`."] Chips(Choice) = "chips" }
old! { "chips" => "`choice` with its `name`", gone: 4 }

pub(super) fn current(b: Box<Choice>) -> Block {
    Block::Choice(b)
}

pub(super) fn before(o: &mut Fields) {
    if !o.get("type").is_some_and(|t| t == "choice") || !o.get("name").is_some_and(serde_json::Value::is_string) {
        return;
    }
    o.retain(|k, _| ["id", "name", "multi", "action", "selected", "options", "show"].contains(&k.as_str()));
    if let Some(s) = o.get_mut("selected").filter(|s| s.is_string()) {
        *s = serde_json::Value::Array(vec![s.take()]);
    }
    if let Some(serde_json::Value::Array(all)) = o.get_mut("options") {
        for opt in all.iter_mut().filter_map(serde_json::Value::as_object_mut) {
            opt.retain(|k, _| k == "value" || k == "label");
        }
    }
    o.insert("type".into(), "chips".into());
}

pub(super) fn sample() -> Vec<Block> {
    let chip = |v: &str| ChoiceOption {
        value: v.into(),
        label: v.into(),
        ..ChoiceOption::default()
    };
    vec![Block::Chips(Box::new(
        Choice::new(vec![chip("low"), chip("high")]).name("effort").id("effort").selected(vec!["high".to_owned()]),
    ))]
}
