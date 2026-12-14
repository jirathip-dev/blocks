use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::kind::{Block, EmptyState, Fallback, Fit, Label, RichEmpty, Tap, Tone};

listed! { 51: Command(Command) = "command" }

wire! {
    /// One command: its `label`, an optional grey `subtitle`, a built-in `icon` tile, extra match `keywords`, a `shortcut` chord holding `mod`, `ctrl` or `alt`, a `badge`, `disabled` to grey it out, and the `tap` it runs.
    pub struct CommandItem {
        id: String,
        label: String,
        subtitle: Option<String>,
        icon: Option<String>,
        keywords: Option<Vec<String>>,
        shortcut: Option<Vec<String>>,
        badge: Option<Label>,
        disabled: Option<bool>,
        tap: Option<Tap>,
    }
}

wire! {
    /// A run of commands under an optional `heading`.
    pub struct CommandGroup {
        heading: Option<String>,
        items: Vec<CommandItem>,
    }
}

wire! {
    /// One foot-line hint: its keycaps and what they do.
    pub struct CommandHint {
        kbd: Vec<String>,
        label: String,
    }
}

kind! {
    /// A command palette: a search field over `groups` of commands that filters at once on the client (with `query`, the action read with `q` as you type, whose reply's groups replace these), ↑ ↓ Home End move a highlight that skips disabled commands, Enter runs it, `empty` shows when nothing matches and `footer` hints sit under it in a pop-up; inside a `modal` or the ⌘K bar it closes with Esc.
    pub struct Command {
        id: Option<String>,
        placeholder: Option<String>,
        query: Option<String>,
        groups: Vec<CommandGroup>,
        empty: Option<EmptyState>,
        footer: Option<Vec<CommandHint>>,
    }
}

const HELD: [&str; 3] = ["mod", "ctrl", "alt"];

fn held(key: &str) -> Option<&'static str> {
    match key.to_lowercase().as_str() {
        "mod" | "⌘" | "cmd" | "command" | "meta" => Some("mod"),
        "ctrl" | "⌃" | "control" => Some("ctrl"),
        "alt" | "⌥" | "opt" | "option" => Some("alt"),
        "shift" | "⇧" => Some("shift"),
        _ => None,
    }
}

fn unfit_shortcut(keys: &[String]) -> Option<String> {
    crate::kind::unfit_kbd(keys).or_else(|| {
        let mods: Vec<Option<&str>> = keys.iter().map(|k| held(k)).collect();
        let chord = keys.join(" ");
        if !mods.iter().flatten().any(|m| HELD.contains(m)) {
            return Some(format!("shortcut {chord} holds no modifier: add mod, ctrl or alt"));
        }
        mods.iter()
            .all(Option::is_some)
            .then(|| format!("shortcut {chord} holds only modifiers: add a key"))
    })
}

impl CommandItem {
    /// A command with this id and label that runs `tap`.
    #[must_use]
    pub fn new(id: impl Into<String>, label: impl Into<String>, tap: Tap) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            tap: Some(tap),
            ..Self::default()
        }
    }

    /// Whether it can run: not `disabled`.
    #[must_use]
    pub fn enabled(&self) -> bool {
        self.disabled != Some(true)
    }
}

/// A command the filter left: the command and the `[from, to)` char ranges of its label the text matched.
pub type Found<'a> = (&'a CommandItem, Vec<(usize, usize)>);

fn folded(s: &str) -> Vec<char> {
    s.chars().flat_map(char::to_lowercase).collect()
}

fn substring(label: &[char], q: &[char]) -> Option<Vec<(usize, usize)>> {
    (0..=label.len().checked_sub(q.len())?)
        .find(|&i| label.get(i..i + q.len()) == Some(q))
        .map(|i| vec![(i, i + q.len())])
}

fn subsequence(label: &[char], q: &[char]) -> Option<Vec<(usize, usize)>> {
    let mut out: Vec<(usize, usize)> = vec![];
    let mut i = 0;
    for c in q.iter().filter(|c| !c.is_whitespace()) {
        i += label.get(i..)?.iter().position(|x| x == c)?;
        match out.last_mut() {
            Some(last) if last.1 == i => last.1 = i + 1,
            _ => out.push((i, i + 1)),
        }
        i += 1;
    }
    Some(out)
}

fn rank(c: &CommandItem, q: &[char], text: &str) -> Option<(bool, Vec<(usize, usize)>)> {
    let label = folded(&c.label);
    if let Some(h) = substring(&label, q) {
        return Some((true, h));
    }
    let said = c.subtitle.iter().chain(c.keywords.iter().flatten());
    if said.map(|s| s.to_lowercase()).any(|s| s.contains(text)) {
        return Some((true, vec![]));
    }
    subsequence(&label, q).map(|h| (false, h))
}

impl Command {
    /// The groups drawn for text `q`, each with its heading: every command when `q` is blank, else in each group the label, subtitle or keyword substring matches, then the label subsequence matches, in order; an emptied group is left out.
    #[must_use]
    pub fn seen(&self, q: &str) -> Vec<(Option<&str>, Vec<Found<'_>>)> {
        let text = q.trim().to_lowercase();
        let want: Vec<char> = text.chars().collect();
        self.groups
            .iter()
            .map(|g| {
                let items = if want.is_empty() {
                    g.items.iter().map(|c| (c, vec![])).collect()
                } else {
                    let (first, loose): (Vec<_>, Vec<_>) = g
                        .items
                        .iter()
                        .filter_map(|c| rank(c, &want, &text).map(|(f, h)| (f, (c, h))))
                        .partition(|r| r.0);
                    first.into_iter().chain(loose).map(|(_, found)| found).collect()
                };
                (g.heading.as_deref(), items)
            })
            .filter(|(_, items): &(Option<&str>, Vec<Found<'_>>)| !items.is_empty())
            .collect()
    }

    /// The text it shows when nothing matches and no `empty` is set.
    pub const EMPTY: &str = "No results";

    /// Every command, group by group.
    pub fn items(&self) -> impl Iterator<Item = &CommandItem> {
        self.groups.iter().flat_map(|g| &g.items)
    }

    /// The text of its empty state.
    #[must_use]
    pub fn empty_text(&self) -> &str {
        self.empty.as_ref().map_or(Self::EMPTY, EmptyState::title)
    }

    /// Why the palette is unfit to send: a command with no id or label, two sharing an id, or an unfit shortcut.
    #[must_use]
    pub fn unfit(&self) -> Option<String> {
        let mut seen = BTreeSet::new();
        self.items().find_map(|c| {
            if c.id.trim().is_empty() {
                return Some(format!("a command with no id: {}", c.label));
            }
            if c.label.trim().is_empty() {
                return Some(format!("command {}: no label", c.id));
            }
            if !seen.insert(c.id.as_str()) {
                return Some(format!("two commands share the id {}", c.id));
            }
            c.shortcut
                .as_deref()
                .and_then(unfit_shortcut)
                .map(|why| format!("command {}: {why}", c.id))
        })
    }

    /// What a client with no palette draws: its placeholder over the commands' labels.
    #[must_use]
    pub fn fallback(&self) -> Fallback {
        let all: Vec<&str> = self.items().map(|c| c.label.as_str()).collect();
        Fallback {
            title: self.placeholder.clone().unwrap_or_else(|| "Commands".into()),
            subtitle: Some(if all.is_empty() { self.empty_text().into() } else { all.join(" · ") }),
            tap: None,
        }
    }
}

impl Fit for Command {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}

fn act(action: &str) -> Tap {
    Tap {
        action: Some(action.into()),
        ..Tap::default()
    }
}

fn url(to: &str) -> Tap {
    Tap {
        url: Some(to.into()),
        ..Tap::default()
    }
}

fn keys(k: &[&str]) -> Vec<String> {
    k.iter().map(|s| (*s).to_owned()).collect()
}

fn hint(kbd: &[&str], label: &str) -> CommandHint {
    CommandHint {
        kbd: kbd.iter().map(|s| (*s).to_owned()).collect(),
        label: label.into(),
    }
}

fn suggestions() -> CommandGroup {
    let deploy = CommandItem {
        subtitle: Some("Ship a service to an environment".into()),
        icon: Some("send".into()),
        keywords: Some(keys(&["ship", "release"])),
        shortcut: Some(keys(&["mod", "D"])),
        ..CommandItem::new("new-deploy", "New deploy", act("new-deploy"))
    };
    let project = CommandItem {
        subtitle: Some("Start from a template".into()),
        icon: Some("plus".into()),
        shortcut: Some(keys(&["mod", "shift", "N"])),
        ..CommandItem::new("new-project", "New project", act("new-project"))
    };
    let inbox = CommandItem {
        icon: Some("inbox".into()),
        badge: Some(Label {
            text: "3 new".into(),
            tone: Some(Tone::Info),
            ..Label::default()
        }),
        ..CommandItem::new("inbox", "Open inbox", url("https://blocks.dev/inbox"))
    };
    CommandGroup {
        heading: Some("Suggestions".into()),
        items: vec![deploy, project, inbox],
    }
}

fn navigation() -> CommandGroup {
    let home = CommandItem {
        icon: Some("home".into()),
        shortcut: Some(keys(&["alt", "H"])),
        ..CommandItem::new("home", "Home", url("https://blocks.dev/"))
    };
    let billing = CommandItem {
        subtitle: Some("Owner only".into()),
        icon: Some("gear".into()),
        disabled: Some(true),
        ..CommandItem::new("billing", "Billing settings", url("https://blocks.dev/billing"))
    };
    let settings = CommandItem {
        icon: Some("gear".into()),
        shortcut: Some(keys(&["mod", ","])),
        ..CommandItem::new("settings", "Settings", url("https://blocks.dev/settings"))
    };
    CommandGroup {
        heading: Some("Navigation".into()),
        items: vec![home, billing, settings],
    }
}

pub(super) fn sample() -> Vec<Block> {
    let empty = RichEmpty {
        icon: Some("search".into()),
        title: "No commands match".into(),
        detail: Some("Try a shorter word.".into()),
        ..RichEmpty::default()
    };
    let palette = Command::new(vec![suggestions(), navigation()])
        .id("cmd")
        .placeholder("Type a command or search…")
        .query("find")
        .empty(empty)
        .footer(vec![
            hint(&["↑", "↓"], "Navigate"),
            hint(&["Enter"], "Open"),
            hint(&["Esc"], "Close"),
        ]);
    vec![Block::Command(Box::new(palette))]
}
