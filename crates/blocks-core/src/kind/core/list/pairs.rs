use super::{List, ListStyle};
use crate::kind::{Act, Block, Label, Row, Shown, Tap, Tone};

pub(super) fn unfit(l: &List) -> Option<String> {
    let pairs = l.style == Some(ListStyle::Pairs);
    match l.columns {
        Some(_) if !pairs => Some("`columns` on a list that is not `style: \"pairs\"`".into()),
        Some(n) if !(1..=3).contains(&n) => Some(format!("{n} `columns`, not 1 to 3")),
        _ => None,
    }
}

pub(super) fn sample() -> List {
    let running = Label {
        text: Shown::Text("running".into()),
        tone: Some(Tone::Working),
        ..Label::default()
    };
    let copy = Act {
        label: "Copy SHA".into(),
        tap: Some(Tap {
            copy: Some("480b2eb9c1d27f0a5e6b3c48d9f1a7e2b5c0d3e4".into()),
            ..Tap::default()
        }),
        ..Act::default()
    };
    let open = Act {
        label: "Open PR".into(),
        action: Some("open-pr".into()),
        ..Act::default()
    };
    let owner = Tap {
        url: Some("https://example.com/jkmacmini".into()),
        ..Tap::default()
    };
    let pair = |id: &str, label: &str, value: Shown| Row::new(label).id(id).value(value);
    let rows = [
        pair("branch", "Branch", Shown::Text("staging".into())),
        pair("sha", "SHA", Shown::Text("480b2eb".into())).button(copy),
        Row::new("Status").id("status").badge(running),
        pair("owner", "Owner", Shown::Text("@jkmacmini".into())).tap(owner),
        pair("checks", "Checks passed", Shown::Number(14.into())).button(open),
        pair("region", "Region", Shown::Text("ap-southeast-1".into())),
    ];
    List::new(rows.into_iter().map(|r| Block::Row(Box::new(r))).collect::<Vec<_>>())
        .id("pairs")
        .style(ListStyle::Pairs)
        .columns(3)
        .empty("No details yet.")
}
