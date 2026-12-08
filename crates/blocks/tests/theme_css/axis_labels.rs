use crate::theme::{walk, with};
use blocks::theme::{css, default, Finish, LabelCase, LabelRole};

#[test]
fn every_label_case_of_every_role_writes_its_own_rule_and_nothing_else() {
    for role in LabelRole::ALL {
        let labelled = |case: LabelCase| {
            let label = serde_json::json!({ "prefix": "\"", "suffix": "]", "case": case });
            with(
                "labels",
                serde_json::json!({ (serde_json::to_value(role).unwrap().as_str().unwrap()): label }),
            )
        };
        walk(LabelCase::ALL, labelled, |case| {
            Finish::Label(*role).selector().map_or_else(String::new, |at| {
                format!(
                    "{at}{{text-transform:{}}}{at}::before{{content:\"\\\"\"}}{at}::after{{content:\"]\"}}",
                    case.css()
                )
            })
        });
        let plain = css(default(), &with("labels", serde_json::json!({})));
        assert_eq!(
            css(default(), &labelled(LabelCase::AsIs)) == plain,
            Finish::Label(*role).selector().is_none(),
            "{role:?}"
        );
    }
}
