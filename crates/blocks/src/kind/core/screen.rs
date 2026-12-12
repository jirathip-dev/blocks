use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::expr::{Expr, Lit, State};
use crate::kind::sample::field;
use crate::kind::{
    Act, Block, Button, Figure, Card, Composer, ComposerChip, Confirm, Fields, Form, Label, List, Locale, Message, NavPhone, Pending, Role, Row,
    SearchField, Section, SectionEdge, SectionFold, Shown, Stat, Submit, Tap, Text, Tone, Toned,
};

listed! { 0: Screen(Screen) = "screen" }

words!(ScreenWidth { Narrow, Medium, Wide });

kind! {
    /// A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `at` names a message to open at: on first draw it sits a quarter of the view below the bar and its row is lit for 2 s, and no `at` or an id that is no message opens as before; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); `width` (narrow, medium or wide) centres the blocks in a column of that width on wide screens, full width below it, and leaves the bar and a side nav at full width; `bar: false` draws no top bar, the title still naming the screen for screen readers; the Swift views and the desktop draw the title and actions and leave Back to the host app. Around the title: `figure` is an avatar stack before it, `mark` is a short badge before it (a project's initials), `trail` the muted crumbs that lead to it, each followed by a `/`, `aside` muted words after it, and `status` a light at the bar's end (a dot in its tone, then its text).
    pub struct Screen {
        id: Option<String>,
        title: Option<String>,
        mark: Option<String>,
        figure: Option<Figure>,
        trail: Option<Vec<String>>,
        aside: Option<String>,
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
        badge: Option<u64>,
        source: Option<String>,
        url: Option<String>,
        sites: Option<u64>,
        personas: Option<Vec<Fields>>,
        threads: Option<Vec<Fields>>,
        locale: Option<Locale>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let shown = Text::new().id("hint").markdown("Ready").show(Expr::Get("ready".into()));
    let state: State = [("ready".to_string(), Lit::Bool(true))].into_iter().collect();
    let screen = Screen::new()
        .id("home")
        .title("Home")
        .state(state)
        .blocks(vec![Block::Text(Box::new(shown))]);
    vec![
        Block::Screen(Box::new(screen)),
        found(),
        side(),
        rail(),
        projects(true),
        projects(false),
        taps(),
        menus(),
        bar(),
        crumbs(),
        opened(),
        bare(),
        column(),
        stacked("two", &["Ana", "Ben"]),
        stacked("three", &["Ana", "Ben", "Chai"]),
        stacked("six", &["Ana", "Ben", "Chai", "Dao", "Eve", "Fah"]),
    ]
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
            section("trip", "Trip summary", vec![Block::Stat(Box::new(stops)), rows("trip-rows", &trip)]).side(true),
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
    Block::Screen(Box::new(Screen::new().id("rail").title("Run 15 · Dock St").blocks(blocks)))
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

fn opened() -> Block {
    let said = [
        "Can the header stay readable while older replies scroll under it?",
        "Yes: the bar keeps its own ground, so text never runs behind the title.",
        "How does the top edge read when an older reply slides under the header?",
        "The 72 px top fade mask dissolves each line before it reaches the status bar, so no header slab cuts across the chat.",
        "And on a phone in landscape?",
        "The same mask, scaled to the shorter view: it never takes more than an eighth of the height.",
        "Does it change under Reduce Motion?",
        "No: the mask is still, only scrolling moves the text under it.",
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
