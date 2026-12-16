use crate::kind::sample::text;
use crate::kind::{Block, Density, Label, List, ListStyle, More, Page, Row, RowActor, Stat, Tap, Tile, Tone};

fn entry(id: &str, title: &str, time: &str, tone: Tone) -> Row {
    Row {
        time: Some(time.into()),
        tone: Some(tone),
        ..Row::new(title).id(id)
    }
}

fn who(name: &str) -> RowActor {
    RowActor {
        name: name.into(),
        ..RowActor::default()
    }
}

fn bot(name: &str) -> RowActor {
    RowActor {
        name: name.into(),
        icon: Some("gear".into()),
        ..RowActor::default()
    }
}

fn tile(label: &str, value: &str) -> Tile {
    Tile {
        label: label.into(),
        value: value.into(),
        ..Tile::default()
    }
}

fn feed(id: &str, rows: Vec<Row>) -> List {
    List::new(rows.into_iter().map(|r| Block::Row(Box::new(r))).collect::<Vec<_>>())
        .id(id)
        .style(ListStyle::Feed)
        .empty("No activity yet")
}

pub(super) fn history() -> List {
    let figures = Block::Stat(Box::new(
        Stat::new().id("run-figures").items(vec![tile("Tests", "412"), tile("Time", "3m 12s")]),
    ));
    let rows = vec![
        Row {
            actor: Some(bot("conductor")),
            meta: Some(vec!["impl-1137 · round 2".into()]),
            ..entry("fd-1", "Review started", "2m ago", Tone::Working)
        },
        Row {
            actor: Some(who("Guy")),
            body: Some("Pushed the fix for the guide rails at 390 px.".into()),
            tap: Some(Tap {
                action: Some("open-commit".into()),
                ..Tap::default()
            }),
            ..entry("fd-2", "Pushed 3 commits", "14m ago", Tone::Ok)
        },
        Row {
            actor: Some(bot("gates")),
            badge: Some(Label {
                text: "flaky".into(),
                tone: Some(Tone::Warn),
                ..Label::default()
            }),
            ..entry("fd-3", "Gate rerun", "31m ago", Tone::Warn)
        },
        Row {
            actor: Some(bot("gates")),
            icon: Some("search".into()),
            detail: Some(vec![figures]),
            detail_label: Some("Show the run".into()),
            open: Some(true),
            ..entry("fd-4", "Check failed", "1h ago", Tone::Bad)
        },
        Row {
            detail: Some(vec![text("measure-note", "Median 41 ms, p90 88 ms over 200 runs.")]),
            detail_label: Some("Show 2 measurements".into()),
            ..entry("fd-5", "Baseline recorded", "2h ago", Tone::Info)
        },
        entry("fd-6", "Lane parked", "Yesterday", Tone::Mute),
    ];
    feed("feed", rows).next(More::Page(Page {
        action: "earlier".into(),
        cursor: "fd-6".into(),
    }))
}

pub(super) fn stream() -> List {
    let rows = vec![
        Row {
            actor: Some(bot("conductor")),
            ..entry("fs-1", "impl-2959 pushed", "09:41", Tone::Ok)
        },
        Row {
            actor: Some(bot("conductor")),
            body: Some("Lane quiet for 30 minutes; nudged once.".into()),
            ..entry("fs-2", "rev-2960 stalled", "09:38", Tone::Warn)
        },
        entry("fs-3", "fix-2961 started", "09:30", Tone::Working),
    ];
    feed("feed-stream", rows).density(Density::Compact)
}

#[cfg(test)]
mod tests {
    use super::history;
    use crate::kind::{Block, Fit, List, ListStyle, Row, Text};

    fn unfit(l: &List) -> Option<String> {
        List::UNFIT.and_then(|f| f(l))
    }

    #[test]
    fn a_feed_list_refuses_an_entry_with_no_id_or_title_or_a_block_that_is_no_row() {
        assert_eq!(unfit(&history()), None);
        let row = |r: Row| Block::Row(Box::new(r));
        let feed = |b: Block| List::new(vec![b]).style(ListStyle::Feed);
        assert_eq!(unfit(&feed(row(Row::new("A")))).as_deref(), Some("a feed entry with no id: A"));
        assert_eq!(unfit(&feed(row(Row::new("").id("a")))).as_deref(), Some("feed entry a: no title"));
        let note = Block::Text(Box::new(Text::new().id("t")));
        assert_eq!(unfit(&feed(note.clone())).as_deref(), Some("a block other than a `row` in a feed"));
        assert_eq!(unfit(&List::new(vec![note, row(Row::new(""))])), None);
    }
}
