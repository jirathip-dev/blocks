use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::expr::{Expr, Lit, State};
use crate::kind::sample::field;
use crate::kind::{
    Act, Block, Button, ButtonStyle, Card, Choice, ChoiceOption, Composer, ComposerChip, ComposerLook, Confirm, Fields, Figure, Fit, Form, Hero,
    Label, List, Locale, Message, Modal, ModalPhone, ModalVariant, NavPhone, Part, Pending, Role, Row, SearchField, Section, SectionEdge, SectionSide,
    SectionFold, SectionFoot, SectionFrame, Shown, Span, Stat, Submit, Tap, Text, Tone, Toned,
};

listed! { 0: Screen(Screen) = "screen" }

words!(HeaderLook { Bar, Floating });

wire! {
    /// A screen's header: `bar` (the default) is the top bar; `floating` draws no bar but round Back and action buttons and the `figures` (one avatar, or two or more as an overlapping group) pinned at the centre over a top fade the scrolled blocks dissolve into, with the title in a pill under them that hides while the blocks scroll and returns once they stop.
    pub struct ScreenHeader {
        look: Option<HeaderLook>,
        figures: Option<Vec<Figure>>,
    }
}

wire! {
    /// A screen's search: a field at the very top of the scroll, hidden on a phone until a pull-down reveals it and opened on a wide screen by a round search button, ⌘K or ⌘F; typing sends `action` with `q`, and a non-empty `value` draws `results` (a `Chats` section of name hits over a `Messages` section of message hits) in place of the blocks, or one line saying nothing matches.
    pub struct ScreenSearch {
        action: String,
        placeholder: Option<String>,
        value: Option<String>,
        results: Option<Vec<Block>>,
    }
}

wire! {
    /// A titleless screen's floating glass chrome: `corner` a round icon button at the top end, `search` a search pill pinned to the bottom that the blocks scroll under.
    pub struct ScreenChrome {
        corner: Option<Act>,
        search: Option<SearchField>,
    }
}

wire! {
    /// A centred floating glass pill over the main column, its `avatars` then its `title`: a tap shows or hides the screen's end column (the inspector, shown when `open`), which opens as a sheet at phone widths.
    pub struct ScreenPill {
        title: String,
        avatars: Option<Vec<String>>,
        open: Option<bool>,
    }
}

wire! {
    /// A floating glass voice call pill under the header: the `avatar`, a live audio waveform (a steady dot under reduced motion), the time counting up as mm:ss from `since` seconds and an End button doing `end`; a tap on the rest does `tap`, and its name is `title`, the time and the tap's label.
    pub struct ScreenCall {
        title: String,
        since: u64,
        tap: Act,
        end: Act,
        avatar: Option<String>,
    }
}

wire! {
    /// A sticky action bar at the bottom of the screen: summary `title` and `subtitle` on the start side and up to three buttons on the end side (secondary `actions` before the `primary` action); stays above the phone bottom nav and reserves its height so it never covers content.
    pub struct ScreenFooter {
        title: Option<String>,
        subtitle: Option<String>,
        actions: Option<Vec<Act>>,
        primary: Option<Act>,
    }
}
wire! {
    /// A toggle chip beside a screen's title: filled in its `tone` and reading `on` while `pressed`, outlined and reading `off` otherwise; a tap sends `action` with `on` set to the state it flips to.
    pub struct ScreenToggle {
        on: String,
        off: String,
        action: String,
        pressed: Option<bool>,
        tone: Option<Tone>,
    }
}

impl ScreenToggle {
    /// The word the chip reads now: `on` while pressed, else `off`.
    #[must_use]
    pub fn word(&self) -> &str {
        if self.pressed == Some(true) { &self.on } else { &self.off }
    }
}

words!(ScreenWidth { Narrow, Medium, Wide });

kind! {
    /// A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `at` names a message to open at: on first draw it sits a quarter of the view below the bar and its row is lit for 2 s, and no `at` or an id that is no message opens as before; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); `width` (narrow, medium or wide) centres the blocks in a column of that width on wide screens, full width below it, and leaves the bar and a side nav at full width; `bar: false` draws no top bar, the title still naming the screen for screen readers; the Swift views and the desktop draw the title and actions and leave Back to the host app. Around the title: `figure` is an avatar stack before it, `mark` is a short badge before it (a project's initials), `trail` the muted crumbs that lead to it, each followed by a `/`, `aside` muted words after it, `toggle` a chip after those (filled when pressed, reading its on or off word) that sends its action when tapped, and `status` a light at the bar's end (a dot in its tone, then its text). Floating glass over the blocks: `chrome` (a corner button and a bottom search pill), `pill` (a centred header pill toggling the end column) and `call` (a voice call pill under the header). `header` swaps the bar for a floating chat header, `search` adds a search field hidden at the top of the scroll, `footer` pins a sticky action bar (summary and up to three buttons, one primary) at the bottom of the main column, above the phone bottom nav, and `follow` toggles bottom-anchored streaming follow (auto-enabled on focus/floating screens or screens carrying messages or streaming text). Under the side-column width its end side sections (not a `drawer` one, nor under a `pill`) draw as a row of tabs over the screen, the main blocks first (named by `main_tab`, else the first main section's header, else the title) then each side section (its `tab`, else its header), showing one at a time; `side_stack: true` stacks them under the main blocks instead.
    pub struct Screen {
        id: Option<String>,
        title: Option<String>,
        mark: Option<String>,
        figure: Option<Figure>,
        trail: Option<Vec<String>>,
        aside: Option<String>,
        toggle: Option<ScreenToggle>,
        status: Option<Label>,
        large: Option<bool>,
        state: Option<State>,
        stream: Option<String>,
        actions: Option<Vec<Act>>,
        blocks: Option<Vec<Block>>,
        back: Option<String>,
        narrow: Option<bool>,
        width: Option<ScreenWidth>,
        bar: Option<bool>,
        at: Option<String>,
        done: Option<Submit>,
        refresh: Option<bool>,
        pending: Option<Pending>,
        focus: Option<bool>,
        follow: Option<bool>,
        badge: Option<u64>,
        source: Option<String>,
        url: Option<String>,
        sites: Option<u64>,
        personas: Option<Vec<Fields>>,
        threads: Option<Vec<Fields>>,
        locale: Option<Locale>,
        header: Option<ScreenHeader>,
        search: Option<ScreenSearch>,
        chrome: Option<ScreenChrome>,
        pill: Option<ScreenPill>,
        call: Option<ScreenCall>,
        footer: Option<ScreenFooter>,
        side_stack: Option<bool>,
        main_tab: Option<String>,
    }
}

const PHONE_TABS: usize = 6;

impl Screen {
    /// Whether the screen's main scroll viewport follows new content at the bottom.
    #[must_use]
    pub fn follows(&self) -> bool {
        if let Some(follow) = self.follow {
            return follow;
        }
        if self.focus == Some(true)
            || self
                .header
                .as_ref()
                .is_some_and(|h| matches!(h.look, Some(HeaderLook::Floating)))
        {
            return true;
        }
        self.blocks.as_deref().is_some_and(has_stream)
    }

    /// The labels of the tab row a phone draws over the screen, the main tab's first, or `None` when its end side sections stack or sit in a drawer or a pill's sheet.
    #[must_use]
    pub fn phone_tabs(&self) -> Option<Vec<String>> {
        let all = self.blocks.as_deref().unwrap_or_default();
        let ends: Vec<&Section> = all.iter().filter_map(end_side).collect();
        let main = |b: &&Block| {
            !matches!(b, Block::Section(s) if s.side.as_ref().is_some_and(|x| !matches!(x, SectionSide::Flag(false))))
                && !matches!(b, Block::Sidebar(_))
                && !matches!(b, Block::Nav(n) if n.side())
        };
        let mains: Vec<&Block> = all.iter().filter(main).collect();
        if self.focus == Some(true)
            || self.pill.is_some()
            || self.side_stack == Some(true)
            || ends.is_empty()
            || ends.len() > PHONE_TABS
            || mains.is_empty()
            || ends.iter().any(|s| s.drawer.as_deref().is_some_and(|d| !d.is_empty()))
        {
            return None;
        }
        let named = |x: Option<&String>| x.filter(|t| !t.is_empty()).cloned();
        let first = mains.first().and_then(|b| match b {
            Block::Section(s) => named(s.header.as_ref()),
            _ => None,
        });
        let lead = named(self.main_tab.as_ref()).or(first).or_else(|| named(self.title.as_ref())).unwrap_or_else(|| "Main".into());
        let sides = ends.iter().map(|s| named(s.tab.as_ref()).or_else(|| named(s.header.as_ref())).unwrap_or_else(|| "Details".into()));
        Some(std::iter::once(lead).chain(sides).collect())
    }
}

fn end_side(b: &Block) -> Option<&Section> {
    match b {
        Block::Section(s) if matches!(s.side, Some(SectionSide::Flag(true) | SectionSide::Edge(SectionEdge::End))) => Some(s),
        _ => None,
    }
}

fn has_stream(blocks: &[Block]) -> bool {
    blocks.iter().any(block_streams)
}

fn block_streams(b: &Block) -> bool {
    match b {
        Block::Message(_) => true,
        Block::Text(t) | Block::Prose(t) => t.streaming == Some(true),
        Block::List(l) => has_stream(&l.rows),
        Block::Card(c) => c.blocks.as_deref().is_some_and(has_stream),
        Block::Section(s) => {
            s.side.is_none()
                && !matches!(s.frame, Some(SectionFrame::Window | SectionFrame::Phone))
                && has_stream(&s.blocks)
        }
        _ => false,
    }
}

impl Fit for Screen {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|s| {
        if let Some(why) = s
            .chrome
            .as_ref()
            .and_then(|c| c.search.as_ref())
            .and_then(SearchField::unfit)
        {
            return Some(why);
        }
        if s.toggle.as_ref().is_some_and(|t| t.on.trim().is_empty() || t.off.trim().is_empty()) {
            return Some("a toggle chip with an empty on or off word".into());
        }
        let f = s.footer.as_ref()?;
        let n = f.actions.as_ref().map_or(0, Vec::len) + usize::from(f.primary.is_some());
        match n {
            0 => Some("a footer with no buttons".into()),
            4.. => Some("a footer with more than three buttons".into()),
            _ => None,
        }
    });
}

pub(super) fn sample() -> Vec<Block> {
    let shown = Text::new().id("hint").markdown("Ready").show(Expr::Get("ready".into()));
    let state: State = [("ready".to_string(), Lit::Bool(true))].into_iter().collect();
    let screen = Screen::new()
        .id("home")
        .title("Home")
        .state(state)
        .blocks(vec![Block::Text(Box::new(shown))]);
    let mut all = vec![Block::Screen(Box::new(screen)), found(), side(), rail(), projects(true), projects(false), taps(), menus(), bar(), crumbs(), toggled(), chat(), crew(), inbox(None), inbox(Some("ship")), inbox(Some("zebra")), opened(), bare(), column(), stacked("two", &["Ana", "Ben"]), stacked("three", &["Ana", "Ben", "Chai"]), stacked("six", &["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"])];
    all.extend([home(), split(true), split(false), call(false), call(true), footer()]);
    all
}

fn icon(label: &str, icon: &str, action: &str) -> Act {
    Act {
        icon: Some(icon.into()),
        ..act(label, action)
    }
}

fn home() -> Block {
    let chats = [("home-c1", "Scout", "14:32"), ("home-c2", "Harbour Rd crew", "13:05"), ("home-c3", "Invoices", "Tue"), ("home-c4", "Bird watch", "Mon")];
    let rows = chats.iter().map(|(id, t, v)| Block::Row(Box::new(Row::new(*t).id(*id).value(Shown::Text((*v).into())))));
    let chrome = ScreenChrome {
        corner: Some(icon("Settings", "gear", "settings")),
        search: Some(SearchField::new("q").label("Search chats").placeholder("Search chats").filters("home-chats")),
    };
    let blocks = vec![Block::List(Box::new(List::new(rows.collect::<Vec<_>>()).id("home-chats")))];
    Block::Screen(Box::new(Screen::new().id("chats").chrome(chrome).blocks(blocks)))
}

fn split(open: bool) -> Block {
    let at = if open { "si" } else { "ss" };
    let chats = [("Scout", true), ("Harbour Rd crew", false), ("Invoices", false)];
    let chat_rows = chats.iter().enumerate().map(|(n, (t, on))| {
        let row = Row::new(*t).id(format!("{at}-c{n}"));
        Block::Row(Box::new(if *on { row.current(true) } else { row }))
    });
    let foot = SectionFoot {
        profile: icon("Ana Marlow", "user", "profile"),
        quick: icon("Quick create", "plus", "quick"),
    };
    let start = Section::new(vec![Block::List(Box::new(List::new(chat_rows.collect::<Vec<_>>()).id(format!("{at}-chats"))))])
        .id(format!("{at}-start"))
        .header("Chats")
        .side(SectionEdge::Start)
        .drawer("☰ Chats")
        .bar(vec![icon("Search", "search", "search"), icon("New chat", "chat", "new-chat")])
        .foot(foot);
    let say = Text::new().id(format!("{at}-say")).markdown("Done. Five shifts, Ana on Monday and Thursday.");
    let hero = Hero::new("Scout").id(format!("{at}-hero")).subtitle("Your crew's assistant");
    let shared = rows(&format!("{at}-shared"), &[(&format!("{at}-files"), "Files"), (&format!("{at}-links"), "Links")]);
    let end = Section::new(vec![Block::Hero(Box::new(hero)), shared])
        .id(format!("{at}-end"))
        .header("Details")
        .side(SectionEdge::End)
        .drawer("Details");
    let pill = ScreenPill {
        title: "Scout".into(),
        avatars: Some(vec!["S".into()]),
        open: Some(open),
    };
    let blocks = vec![Block::Section(Box::new(start)), Block::Text(Box::new(say)), Block::Section(Box::new(end))];
    let id = if open { "inspector" } else { "inspector-shut" };
    Block::Screen(Box::new(Screen::new().id(id).pill(pill).blocks(blocks)))
}

fn call(sheet: bool) -> Block {
    let call = ScreenCall {
        title: "Call with Scout".into(),
        since: 134,
        tap: act("Call settings", "call-settings"),
        end: act("End", "end-call"),
        avatar: Some("🐦".into()),
    };
    let blocks = if sheet {
        vec![settings()]
    } else {
        let say = Text::new().id("cp-say").markdown("Van 7 is back in service, so the Tuesday run is covered.");
        vec![Block::Text(Box::new(say))]
    };
    let id = if sheet { "call-sheet" } else { "call" };
    Block::Screen(Box::new(Screen::new().id(id).title("Scout").back("Chats").call(call).blocks(blocks)))
}

fn settings() -> Block {
    let pick = |id: &str, header: &str, selected: &str, opts: &[(&str, &str)]| {
        let opts = opts.iter().map(|(value, label)| ChoiceOption {
            value: (*value).into(),
            label: (*label).into(),
            ..ChoiceOption::default()
        });
        let choice = Choice::new(opts.collect::<Vec<_>>()).id(id).name(id).selected(selected).action(id);
        Block::Section(Box::new(Section::new(vec![Block::Choice(Box::new(choice))]).id(format!("{id}-s")).header(header)))
    };
    let blocks = vec![
        pick("cs-mic", "Microphone", "on", &[("on", "On"), ("muted", "Muted")]),
        pick("cs-out", "Audio output", "speaker", &[("speaker", "Speaker"), ("phone", "iPhone"), ("airpods", "AirPods")]),
        pick("cs-noise", "Noise isolation", "voice", &[("standard", "Standard"), ("voice", "Voice isolation")]),
        Block::Button(Box::new(Button::new("End call").id("cs-end").action("end-call").style(ButtonStyle::Plain))),
    ];
    let modal = Modal::new("Call settings", blocks)
        .id("cs-settings")
        .variant(ModalVariant::Side)
        .phone(ModalPhone::Sheet)
        .close("call-settings-close");
    Block::Modal(Box::new(modal))
}

fn stacked(id: &str, names: &[&str]) -> Block {
    let row = Row::new("Launch team")
        .id(format!("{id}-row"))
        .figure(crate::kind::sample::stack(names))
        .value(Shown::Text("9:41".into()));
    let list = List::new(vec![Block::Row(Box::new(row))]).id(format!("{id}-rows"));
    let screen = Screen::new()
        .id(id)
        .title("Launch team")
        .figure(crate::kind::sample::stack(names))
        .blocks(vec![Block::List(Box::new(list))]);
    Block::Screen(Box::new(screen))
}

fn rows(id: &str, rows: &[(&str, &str)]) -> Block {
    let rows = rows.iter().map(|(id, t)| Block::Row(Box::new(Row::new(*t).id(*id))));
    Block::List(Box::new(List::new(rows.collect::<Vec<_>>()).id(id)))
}

fn found() -> Block {
    let q = SearchField::new("q").label("Search").value("ops").placeholder("Search every app");
    let group = |id: &str, header: &str, hits: &[(&str, &str)]| {
        let list = rows(&format!("rows-{id}"), hits);
        Block::Section(Box::new(Section::new(vec![list]).id(format!("hits-{id}")).header(header)))
    };
    let blocks = vec![
        Block::Form(Box::new(Form::new(vec![q.into()]).id("find").action("find"))),
        group("hr", "HR", &[("hr-1", "Ops shift swaps"), ("hr-2", "Ops leave requests")]),
        group("fleet", "Fleet", &[("fl-1", "Ops trucks in Bangkok")]),
    ];
    Block::Screen(Box::new(Screen::new().id("hub").title("Apps").blocks(blocks)))
}

fn side() -> Block {
    let rows = |id: &str, rows: &[(&str, &str, &str)]| {
        let rows = rows.iter().map(|(id, t, v)| Block::Row(Box::new(Row::new(*t).id(*id).value(Shown::Text((*v).into())))));
        Block::List(Box::new(List::new(rows.collect::<Vec<_>>()).id(id)))
    };
    let section = |id: &str, header: &str, blocks: Vec<Block>| Section::new(blocks).id(id).header(header);
    let button = |id: &str, label: &str| Block::Button(Box::new(Button::new(label).id(id).action(id)));
    let lines = [
        ("l1", "Sourdough loaf × 24", "24"),
        ("l2", "Rye bread × 12", "12"),
        ("l3", "Croissant tray × 4", "4"),
        ("l4", "Oat milk 1 L × 10", "8"),
    ];
    let trip = [
        ("trip-van", "Vehicle", "Van 7 · LB-221"),
        ("trip-km", "Distance", "42 km"),
        ("trip-next", "Next stop", "10:25"),
    ];
    let stops = Stat::new().id("trip-stops").label("stops left").value(Shown::Number(6.into()));
    let blocks = vec![
        Block::Section(Box::new(section("lines", "Lines · 4 of 6", vec![rows("line-rows", &lines)]))),
        Block::Section(Box::new(
            section("trip", "Trip summary", vec![Block::Stat(Box::new(stops)), rows("trip-rows", &trip)]).side(true).tab("Trip"),
        )),
        button("report", "Report a problem"),
        button("next", "Next: proof"),
        Block::Section(Box::new(
            section("customer", "Customer", vec![rows("cust-rows", &[("cust-who", "Ana Marlow", "owner")])]).side(true),
        )),
    ];
    Block::Screen(Box::new(Screen::new().id("side").title("Run 14 · Harbour Rd").blocks(blocks)))
}

fn rail() -> Block {
    let list = rows("rail-rows", &[("rail-1", "Sourdough loaf × 24"), ("rail-2", "Rye bread × 12")]);
    let stops = Stat::new().id("rail-stops").label("stops left").value(Shown::Number(6.into()));
    let blocks = vec![
        Block::Sidebar(Box::new(super::nav::side().id("rail-nav"))),
        Block::Section(Box::new(Section::new(vec![list]).id("rail-lines").header("Lines"))),
        Block::Section(Box::new(Section::new(vec![Block::Stat(Box::new(stops))]).id("rail-trip").header("Trip summary").side(true))),
    ];
    Block::Screen(Box::new(Screen::new().id("rail").title("Run 15 · Dock St").side_stack(true).blocks(blocks)))
}

fn projects(open: bool) -> Block {
    let open_one = |label: &str| Act {
        label: label.into(),
        action: Some("open".into()),
        ..Act::default()
    };
    let row = |id: &str, title: &str, due: &str| {
        Block::Row(Box::new(Row::new(title).id(id).value(Shown::Text(due.into())).button(open_one("Open"))))
    };
    let at = if open { "pr" } else { "pf" };
    let list = vec![
        row(&format!("{at}-1"), "Harbour Road resurfacing, phase two", "12 May"),
        row(&format!("{at}-2"), "Dock Street lighting", "3 Jun"),
        row(&format!("{at}-3"), "Depot roof", "28 Jun"),
    ];
    let side = Section::new(vec![Block::List(Box::new(List::new(list).id(format!("{at}-list"))))])
        .id(format!("{at}-projects"))
        .header("Projects")
        .side(SectionEdge::Start)
        .fold(SectionFold { open })
        .drawer("☰ 3 projects");
    let note = Text::new().id(format!("{at}-note")).markdown("Costs for **Harbour Road resurfacing, phase two**.");
    let blocks = vec![
        Block::Nav(Box::new(super::nav::side().id(format!("{at}-nav")).phone(NavPhone::Drawer))),
        Block::Section(Box::new(side)),
        Block::Section(Box::new(Section::new(vec![Block::Text(Box::new(note))]).id(format!("{at}-main")).header("Costing"))),
    ];
    let id = if open { "projects" } else { "projects-rail" };
    Block::Screen(Box::new(Screen::new().id(id).title("Service costing").blocks(blocks)))
}

fn taps() -> Block {
    let act = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let tap = |action: &str| Tap {
        action: Some(action.into()),
        ..Tap::default()
    };
    let open = Tap {
        values: Some([("thread".to_string(), "1".into())].into_iter().collect()),
        ..tap("open-thread")
    };
    let delete = Act {
        tone: Some(Tone::Bad),
        ..act("Delete", "delete")
    };
    let rows = vec![
        Row::new("Release notes")
            .id("thread-1")
            .subtitle(Toned::Text("two new replies".into()))
            .tap(open),
        Row::new("Build failures").id("thread-2").button(act("Mute", "mute")),
        Row::new("Old draft").id("thread-3").swipe(vec![act("Archive", "archive"), delete]),
    ];
    let rows: Vec<Block> = rows.into_iter().map(|r| Block::Row(Box::new(r))).collect();
    let card = Card::new()
        .id("digest")
        .title("Weekly digest")
        .subtitle(Toned::Text("five threads moved this week".into()))
        .tap(tap("open-digest"));
    let blocks = vec![Block::List(Box::new(List::new(rows).id("threads"))), Block::Card(Box::new(card))];
    Block::Screen(Box::new(Screen::new().id("taps").title("Threads").blocks(blocks)))
}

fn bar() -> Block {
    let stops = (1..=24).map(|n| Block::Row(Box::new(Row::new(format!("Stop {n} · Harbour Rd {}", n * 2)).id(format!("stop-{n}")))));
    let blocks = vec![Block::List(Box::new(List::new(stops.collect::<Vec<_>>()).id("stops")))];
    let screen = Screen::new()
        .id("bar")
        .title("Run 14")
        .back("Runs")
        .narrow(true)
        .actions(vec![act("Call", "call"), act("Report", "report")])
        .blocks(blocks);
    Block::Screen(Box::new(screen))
}

fn crumbs() -> Block {
    let rows = [("r-1", "Morning run", false), ("r-2", "Run 14", true), ("r-3", "Evening run", false)];
    let rows = rows.iter().map(|(id, t, on)| {
        let row = Row::new(*t).id(*id);
        Block::Row(Box::new(if *on { row.current(true) } else { row }))
    });
    let status = Label {
        text: Shown::Text("online".into()),
        tone: Some(Tone::Ok),
        ..Label::default()
    };
    let screen = Screen::new()
        .id("crumbs")
        .title("Run 14")
        .mark("HB")
        .trail(vec!["Harbour".into(), "Runs".into()])
        .aside("today")
        .status(status)
        .actions(vec![act("Report", "report")])
        .blocks(vec![Block::List(Box::new(List::new(rows.collect::<Vec<_>>()).id("runs")))]);
    Block::Screen(Box::new(screen))
}

fn toggled() -> Block {
    let toggle = ScreenToggle {
        on: "Public".into(),
        off: "Hidden".into(),
        action: "visibility".into(),
        pressed: Some(true),
        tone: Some(Tone::Ok),
    };
    let say = Text::new().id("toggled-say").markdown("Anyone with the link can read this page.");
    let screen = Screen::new()
        .id("toggled")
        .title("Harbour notes")
        .back("Pages")
        .toggle(toggle)
        .actions(vec![act("Share", "share")])
        .blocks(vec![Block::Text(Box::new(say))]);
    Block::Screen(Box::new(screen))
}

fn opened() -> Block {
    let said = [
        "Can the header stay readable while older replies scroll under it?",
        "Yes: the bar keeps its own ground, so text never runs behind the title.",
        "How does the top edge read when an older reply slides under the header?",
        "The 72 px top fade mask dissolves each line before it reaches the status bar, so no header slab cuts across the chat.",
        "And on a phone in landscape?",
        "The same mask, scaled to the shorter view: it never takes more than an eighth of the height, and leaves plenty of room for the latest lines below the bar.",
        "Does it change under Reduce Motion?",
        "No: the mask is still, only scrolling moves the text under it, and the opened-at highlight holds steady for two seconds before clearing at once.",
        "Ship it then.",
        "Shipping in the next build.",
    ];
    let blocks = said.iter().enumerate().map(|(i, t)| {
        let (role, name) = if i % 2 == 0 { (Role::Owner, "You") } else { (Role::Agent, "Pip") };
        let id = format!("at-m{}", i + 1);
        let text = Block::Text(Box::new(Text::new().id(format!("{id}-t")).markdown(*t)));
        Block::Message(Box::new(Message::new(role, name).id(id).time(format!("14:{}", 20 + i)).blocks(vec![text])))
    });
    let screen = Screen::new().id("message-at").title("Pip").back("Chats").narrow(true).focus(true).at("at-m4");
    Block::Screen(Box::new(screen.blocks(blocks.collect::<Vec<_>>())))
}

fn bare() -> Block {
    let chats = rows("chats", &[("chat-1", "Pip · the build is green"), ("chat-2", "Ada · two new replies"), ("chat-3", "Kit · lunch?")]);
    Block::Screen(Box::new(Screen::new().id("bare").title("Home").bar(false).blocks(vec![chats])))
}

fn column() -> Block {
    let fields = vec![
        field("name", "Name"),
        field("email", "Email"),
        field("phone", "Phone"),
    ];
    let blocks = vec![
        Block::Sidebar(Box::new(super::nav::side().id("column-nav"))),
        Block::Form(Box::new(Form::new(fields).id("profile").action("save"))),
    ];
    let screen = Screen::new()
        .id("column")
        .title("Profile")
        .width(ScreenWidth::Medium)
        .actions(vec![act("Save", "save")])
        .blocks(blocks);
    Block::Screen(Box::new(screen))
}

pub(super) fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn bad(label: &str, action: &str, title: &str) -> Act {
    let confirm = Confirm {
        title: title.into(),
        destructive: Some(true),
        ..Confirm::default()
    };
    Act {
        tone: Some(Tone::Bad),
        confirm: Some(confirm),
        ..act(label, action)
    }
}

fn open(to: &str) -> Tap {
    Tap {
        open: Some(to.into()),
        ..Tap::default()
    }
}

fn pack() -> Card {
    let archive = Act {
        enabled: Some(Expr::Get("archivable".into())),
        ..act("Archive", "archive")
    };
    let pack = vec![
        act("Rename", "rename"),
        act("Duplicate", "duplicate"),
        archive,
        bad("Delete", "delete", "Delete this pack?"),
    ];
    let order = || vec![act("Move up", "up"), act("Move down", "down")];
    let rows = vec![
        Row::new("Brakes")
            .id("brakes")
            .button(bad("Remove", "drop", "Remove Brakes?"))
            .menu(order()),
        Row::new("Lights, reflectors and every lamp fitted to the trailer")
            .id("lights")
            .tap(open("/screens/lights"))
            .menu(order()),
    ];
    let rows: Vec<Block> = rows.into_iter().map(|r| Block::Row(Box::new(r))).collect();
    Card::new()
        .id("pack")
        .title("Inspection pack")
        .menu(pack)
        .blocks(vec![Block::List(Box::new(List::new(rows).id("modules")))])
}

fn say() -> Composer {
    let chip = |name: &str, cur: Option<&str>, all: &[&str]| ComposerChip {
        name: name.into(),
        cur: cur.map(Into::into),
        all: all.iter().map(|a| (*a).into()).collect(),
        icon: None,
    };
    let projects = [
        "blocks",
        "atlas",
        "harbour",
        "meridian",
        "cobalt",
        "juniper",
        "saltmarsh",
        "ledger",
        "beacon",
        "orchard",
        "quarry",
        "tidewater",
        "the trailer inspection records for every depot in the region",
        "lantern",
    ];
    let acts: BTreeMap<String, String> = [("model".into(), "pick".into())].into_iter().collect();
    Composer::new("say")
        .id("say")
        .placeholder("message the team")
        .acts(acts)
        .chips(vec![
            chip("model", Some("fable"), &["fable", "opus", "sonnet", "haiku"]),
            chip("effort", None, &["low", "medium", "high"]),
            chip("project", Some("blocks"), &projects),
        ])
}

fn menus() -> Block {
    let settings = Act {
        label: "Settings".into(),
        tap: Some(open("/screens/settings")),
        ..Act::default()
    };
    let account = Act {
        label: "Account".into(),
        icon: Some("more".into()),
        menu: Some(vec![settings, act("Install app", "install"), bad("Sign out", "sign-out", "Sign out?")]),
        ..Act::default()
    };
    let state: State = [("archivable".to_string(), Lit::Bool(false))].into_iter().collect();
    let blocks = vec![
        Block::Card(Box::new(pack())),
        Block::Text(Box::new(Text::new().id("hint").markdown("Tap outside a menu to close it."))),
        Block::Composer(Box::new(say())),
    ];
    let screen = Screen::new()
        .id("menus")
        .title("Packs")
        .state(state)
        .actions(vec![account, act("New pack", "new")])
        .blocks(blocks);
    Block::Screen(Box::new(screen))
}

fn face(avatar: &str) -> Figure {
    Figure {
        avatar: Some(avatar.into()),
        ..Figure::default()
    }
}

fn said(id: &str, who: &str, time: &str, text: &str) -> Block {
    let spans = vec![Span {
        text: text.into(),
        ..Span::default()
    }];
    let text = Text::new().id(format!("{id}-text")).parts(vec![Part::Para { spans }]);
    let (role, name) = if who == "me" { (Role::Owner, "Me") } else { (Role::Agent, who) };
    let message = Message::new(role, name).id(id).time(time).blocks(vec![Block::Text(Box::new(text))]);
    Block::Message(Box::new(message))
}

fn floating(id: &str, title: &str, figures: Vec<Figure>, lines: &[(&str, &str)]) -> Block {
    let mut blocks: Vec<Block> = (16..)
        .zip(lines)
        .map(|(n, (who, text))| said(&format!("{id}-m{n}"), who, &format!("14:{n}"), text))
        .collect();
    let say = Composer::new("say").id(format!("{id}-say")).placeholder("Message").look(ComposerLook::Pill);
    blocks.push(Block::Composer(Box::new(say)));
    let header = ScreenHeader {
        look: Some(HeaderLook::Floating),
        figures: Some(figures),
    };
    let screen = Screen::new()
        .id(id)
        .title(title)
        .back("Chats")
        .focus(true)
        .header(header)
        .actions(vec![Act {
            icon: Some("phone".into()),
            ..act("Call", "call")
        }])
        .blocks(blocks);
    Block::Screen(Box::new(screen))
}

fn chat() -> Block {
    let lines = [
        ("Pip", "Morning! The harbour run is loaded and the van is warming up."),
        ("me", "Great. Any change to the stops?"),
        ("Pip", "Two: Dock St moved to 10:25 and Harbour Rd wants the rye first."),
        ("me", "Fine by me. Ship it."),
        ("Pip", "On it. I will ping you from the first stop."),
    ];
    floating("chat", "Pip", vec![face("media/sample.svg")], &lines)
}

fn crew() -> Block {
    let lines = [
        ("Ana", "Van 7 is back from the depot."),
        ("Ben", "I can take the evening run."),
        ("me", "Thanks both. Ben, the trailer needs its lights checked first."),
    ];
    floating("crew", "Crew", vec![face("Ana"), face("Ben"), face("Cy")], &lines)
}

fn opens(action: &str, values: &[(&str, &str)]) -> Tap {
    Tap {
        action: Some(action.into()),
        values: Some(values.iter().map(|(k, v)| ((*k).to_string(), (*v).into())).collect()),
        ..Tap::default()
    }
}

fn hits(id: &str, header: &str, rows: Vec<Row>) -> Block {
    let rows: Vec<Block> = rows.into_iter().map(|r| Block::Row(Box::new(r))).collect();
    let list = Block::List(Box::new(List::new(rows).id(format!("{id}-rows"))));
    Block::Section(Box::new(Section::new(vec![list]).id(id).header(header)))
}

fn inbox(q: Option<&str>) -> Block {
    let chat = |id: &str, title: &str, sub: &str| {
        Row::new(title)
            .id(id)
            .subtitle(Toned::Text(sub.into()))
            .tap(opens("open", &[("chat", id)]))
    };
    let chats = vec![
        chat("in-pip", "Pip", "On it. I will ping you from the first stop."),
        chat("in-crew", "Crew", "Thanks both."),
        chat("in-ana", "Ana", "Van 7 is back from the depot."),
    ];
    let rows: Vec<Block> = chats.into_iter().map(|r| Block::Row(Box::new(r))).collect();
    let (id, results) = match q {
        None => ("inbox", None),
        Some("ship") => {
            let snippet = Label {
                text: Shown::Text("Fine by me. Ship it.".into()),
                hits: Some(vec![[12, 16]]),
                ..Label::default()
            };
            let said = Row::new("Pip")
                .id("hit-m19")
                .figure(crate::kind::sample::stack(&["Pip"]))
                .subtitle(Toned::Label(snippet))
                .value(Shown::Text("14:19".into()))
                .tap(opens("jump", &[("chat", "in-pip"), ("message", "chat-m19")]));
            let results = vec![
                hits("hit-chats", "Chats", vec![chat("hit-ship", "Shipping desk", "Pallets for Dock St.")]),
                hits("hit-messages", "Messages", vec![said]),
            ];
            ("inbox-found", Some(results))
        }
        Some(_) => ("inbox-none", Some(vec![])),
    };
    let search = ScreenSearch {
        action: "find".into(),
        placeholder: Some("Search chats and messages".into()),
        value: q.map(Into::into),
        results,
    };
    let screen = Screen::new()
        .id(id)
        .title("Chats")
        .search(search)
        .blocks(vec![Block::List(Box::new(List::new(rows).id(format!("{id}-list"))))]);
    Block::Screen(Box::new(screen))
}

fn footer() -> Block {
    let fields = vec![
        field("site", "Site"),
        field("shift", "Shift"),
        field("foreman", "Foreman"),
        field("notes", "Notes"),
    ];
    let form_act = |label: &str, action: &str| Act {
        form: Some("timesheet".into()),
        ..act(label, action)
    };
    let bar = ScreenFooter {
        title: Some("7 people · 77 h".into()),
        subtitle: Some("Sun 20 Dec · 08:00–19:00".into()),
        actions: Some(vec![form_act("Save draft", "save-draft")]),
        primary: Some(form_act("Submit", "submit")),
    };
    let blocks = vec![
        Block::Nav(Box::new(super::nav::side().id("foot-nav"))),
        Block::Form(Box::new(Form::new(fields).id("timesheet").action("save"))),
    ];
    let screen = Screen::new()
        .id("footer")
        .title("Timesheet")
        .width(ScreenWidth::Medium)
        .blocks(blocks)
        .footer(bar);
    Block::Screen(Box::new(screen))
}
