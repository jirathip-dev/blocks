use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::kind::{Act, Block, Fields, Fit, Muted, Tap, Tone};

listed! { 26: Nav(Nav) = "nav", 37: #[doc = "The nav kind's side nav under its older name: write `nav`."] Sidebar(Nav) = "sidebar" }
old! { "sidebar" => "`nav`", gone: 4 }

words!(NavVariant { Side, Bar, Trail });
words!(NavPhone { Tabs, Labelled, Drawer });

wire! {
    /// A count on a link; the `bad` tone draws it as needing attention.
    pub struct NavBadge {
        count: u64,
        tone: Option<Tone>,
    }
}

wire! {
    /// A nav link: its label, page, glyph icon or image icon (a URL or data URI), badge, whether it is current, and `muted` when it is listed but cannot be picked.
    pub struct NavLink {
        label: String,
        href: String,
        icon: Option<String>,
        image: Option<String>,
        current: Option<bool>,
        badge: Option<NavBadge>,
        muted: Option<Muted>,
    }
}

wire! {
    /// A footer row: a link, or with `menu` an entry that opens a menu of acts above it.
    pub struct NavFooter {
        label: String,
        href: Option<String>,
        icon: Option<String>,
        image: Option<String>,
        current: Option<bool>,
        badge: Option<NavBadge>,
        menu: Option<Vec<Act>>,
    }
}

wire! {
    /// A group's row: a link (`muted` when it is listed but cannot be picked), or with `children` a parent that opens to show its links.
    pub struct NavItem {
        label: String,
        href: Option<String>,
        icon: Option<String>,
        image: Option<String>,
        current: Option<bool>,
        badge: Option<NavBadge>,
        muted: Option<Muted>,
        open: Option<bool>,
        children: Option<Vec<NavLink>>,
    }
}

wire! {
    /// A run of rows under an optional title; `wide` draws it only in a wide screen's side nav, never in a phone's tab bar or More sheet.
    pub struct NavGroup {
        title: Option<String>,
        links: Vec<NavItem>,
        wide: Option<bool>,
    }
}

wire! {
    /// One level of a trail: its label, an optional line icon and the tap that goes there.
    pub struct NavCrumb {
        label: String,
        icon: Option<String>,
        tap: Option<Tap>,
    }
}

kind! {
    /// Navigation: a side nav (an icon rail that opens on hover or pin, whose footer items can link or open a `menu` popover above them; on a phone a bottom tab bar of icons, with `phone` "labelled" each icon over its label, or with `phone` "drawer" a ☰ in the screen's top bar that opens its groups and footer in a left drawer; `pinned` starts it pinned on wide screens until the user's own pin), or with `variant` "bar" one row of links, or with `variant` "trail" a breadcrumb of `items`, root first, the last the current page (`groups` empty): past `max_visible` (default 4) the middle levels fold into a … menu, and a phone shows a back link to the parent.
    pub struct Nav {
        id: Option<String>,
        label: String,
        brand: Option<NavLink>,
        groups: Vec<NavGroup>,
        footer: Option<Vec<NavFooter>>,
        empty: Option<String>,
        pinned: Option<bool>,
        variant: Option<NavVariant>,
        phone: Option<NavPhone>,
        items: Option<Vec<NavCrumb>>,
        max_visible: Option<u8>,
    }
}

/// What a trail draws on a wide screen: shown levels by index, with `None` where the … menu of folded levels sits.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Crumbs {
    pub shown: Vec<Option<usize>>,
    pub folded: Vec<usize>,
}

impl Nav {
    /// Whether it draws as one row of links.
    #[must_use]
    pub fn bar(&self) -> bool {
        self.variant == Some(NavVariant::Bar)
    }

    /// Whether it draws as a breadcrumb trail.
    #[must_use]
    pub fn trail(&self) -> bool {
        self.variant == Some(NavVariant::Trail)
    }

    /// Whether it draws as a side nav: neither a bar nor a trail.
    #[must_use]
    pub fn side(&self) -> bool {
        !self.bar() && !self.trail()
    }

    /// A trail's levels, root first.
    #[must_use]
    pub fn crumbs(&self) -> &[NavCrumb] {
        self.items.as_deref().unwrap_or_default()
    }

    /// The most levels a trail draws before the middle ones fold.
    #[must_use]
    pub fn most(&self) -> usize {
        usize::from(self.max_visible.unwrap_or(4).max(2))
    }

    /// The levels a trail draws and folds: the root, a … menu, then the last two (one when `max_visible` is 2).
    #[must_use]
    pub fn folds(&self) -> Crumbs {
        let n = self.crumbs().len();
        let most = self.most();
        if n <= most {
            return Crumbs {
                shown: (0..n).map(Some).collect(),
                folded: vec![],
            };
        }
        let tail = if most > 2 { 2 } else { 1 };
        let mut shown = vec![Some(0), None];
        shown.extend((n - tail..n).map(Some));
        Crumbs {
            shown,
            folded: (1..n - tail).collect(),
        }
    }

    /// The level a phone's back link goes to: the last tappable one before the current page.
    #[must_use]
    pub fn back(&self) -> Option<&NavCrumb> {
        let (_, before) = self.crumbs().split_last()?;
        before.iter().rev().find(|i| i.tap.is_some())
    }

    fn unfit_trail(&self) -> Option<String> {
        if !self.groups.is_empty() || self.brand.is_some() || self.footer.is_some() {
            return Some("a trail with groups, a brand or a footer".into());
        }
        if self.crumbs().is_empty() {
            return Some("a trail with no levels".into());
        }
        if self.max_visible.is_some_and(|m| m < 2) {
            return Some("a trail's max_visible under 2".into());
        }
        let blank = self.crumbs().iter().position(|i| i.label.trim().is_empty());
        blank.map(|n| format!("trail level {n} has no label"))
    }

    /// Every link of every group in order, then the footer's: what a bar draws after its brand.
    pub fn links(&self) -> impl Iterator<Item = NavItem> + '_ {
        let footer = self.footer.iter().flatten().map(|l| NavItem {
            label: l.label.clone(),
            href: l.href.clone(),
            icon: l.icon.clone(),
            image: l.image.clone(),
            current: l.current,
            badge: l.badge.clone(),
            ..NavItem::default()
        });
        self.groups.iter().flat_map(|g| g.links.iter().cloned()).chain(footer)
    }

    fn unfit_muted(&self) -> Option<String> {
        let picked = |m: Option<&Muted>, current: Option<bool>| m.is_some() && current == Some(true);
        let items = self.groups.iter().flat_map(|g| &g.links);
        let item = items.clone().any(|l| picked(l.muted.as_ref(), l.current) || (l.muted.is_some() && l.children.is_some()));
        let kids = items.flat_map(|l| l.children.iter().flatten()).chain(self.brand.iter());
        (item || kids.into_iter().any(|l| picked(l.muted.as_ref(), l.current)))
            .then(|| "a `muted` link that is `current` or has `children`".into())
    }

    fn unfit(&self) -> Option<String> {
        if self.trail() {
            return self.unfit_trail();
        }
        if let Some(why) = self.unfit_muted() {
            return Some(why);
        }
        if self.items.is_some() || self.max_visible.is_some() {
            return Some("`items` or `max_visible` on a nav that is not a trail".into());
        }
        if !self.bar() {
            return None;
        }
        if self.pinned.is_some() {
            return Some("a bar with `pinned`".into());
        }
        if self.phone.is_some() {
            return Some("a bar with `phone`".into());
        }
        if self.groups.iter().flat_map(|g| &g.links).any(|l| l.children.is_some() || l.muted.is_some()) {
            return Some("a bar with `children` or `muted` on an item".into());
        }
        let menu = self.footer.iter().flatten().any(|l| l.menu.is_some());
        menu.then(|| "a bar with `menu` on a footer item".into())
    }
}

impl Fit for Nav {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

pub(super) fn current(b: Box<Nav>) -> Block {
    Block::Nav(b)
}

pub(super) fn before(o: &mut Fields) {
    if o.get("type").is_none_or(|t| t != "nav") || !o.get("groups").is_some_and(Value::is_array) {
        return;
    }
    let Ok(nav) = serde_json::from_value::<Nav>(Value::Object(o.clone())) else {
        return;
    };
    if !nav.bar() {
        o.remove("variant");
        o.insert("type".into(), "sidebar".into());
        return;
    }
    let link = |label: &str, href: &str, current: Option<bool>| {
        let mut l = Fields::from_iter([("label".into(), label.into()), ("href".into(), href.into())]);
        if let Some(c) = current {
            l.insert("current".into(), c.into());
        }
        Value::Object(l)
    };
    let links: Vec<Value> = nav
        .links()
        .filter_map(|l| Some(link(&l.label, l.href.as_deref()?, l.current)))
        .collect();
    o.retain(|k, _| ["id", "show"].contains(&k.as_str()));
    o.insert("type".into(), "nav".into());
    if let Some(b) = &nav.brand {
        o.insert("brand".into(), link(&b.label, &b.href, b.current));
    }
    o.insert("links".into(), links.into());
}

fn page(label: &str, href: &str) -> NavLink {
    NavLink {
        label: label.into(),
        href: href.into(),
        ..NavLink::default()
    }
}

fn link(label: &str, icon: &str, href: &str) -> NavLink {
    NavLink {
        icon: Some(icon.into()),
        ..page(label, href)
    }
}

fn item(l: NavLink) -> NavItem {
    NavItem {
        label: l.label,
        href: Some(l.href),
        icon: l.icon,
        image: l.image,
        current: l.current,
        badge: l.badge,
        ..NavItem::default()
    }
}

fn footer_link(l: NavLink) -> NavFooter {
    NavFooter {
        label: l.label,
        href: Some(l.href),
        icon: l.icon,
        image: l.image,
        current: l.current,
        badge: l.badge,
        menu: None,
    }
}

pub(super) fn side() -> Nav {
    let home = NavLink {
        image: Some("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mOQz39NEmIY1TCqYfhqAACg0HkQHKvk/AAAAABJRU5ErkJggg==".into()),
        ..page("Home", "#home")
    };
    let inbox = NavLink {
        current: Some(true),
        badge: Some(NavBadge {
            count: 12,
            tone: None,
        }),
        ..link("Inbox", "✉", "#inbox")
    };
    let alerts = NavLink {
        badge: Some(NavBadge {
            count: 3,
            tone: Some(Tone::Bad),
        }),
        ..link("Alerts", "⚑", "#alerts")
    };
    let projects = NavItem {
        href: None,
        open: Some(true),
        children: Some(vec![
            page("Spring launch", "#spring"),
            page("Archive", "#archive"),
        ]),
        ..item(link("Projects", "◆", "#projects"))
    };
    let groups = vec![
        NavGroup {
            title: None,
            links: vec![item(home), item(inbox)],
            wide: None,
        },
        NavGroup {
            title: Some("Work".into()),
            links: vec![projects, item(alerts)],
            wide: None,
        },
    ];
    Nav::new("main", groups)
        .id("side")
        .brand(link("Workspace", "◈", "#home"))
        .footer(vec![footer_link(link("Settings", "⚙", "#settings"))])
        .empty("No pages yet")
}

pub(super) fn sample() -> Vec<Block> {
    let docs = NavLink {
        current: Some(true),
        ..page("Docs", "/docs")
    };
    let groups = vec![NavGroup {
        title: None,
        links: vec![item(docs), item(page("Guides", "/guides"))],
        wide: None,
    }];
    let bar = Nav::new("site", groups)
        .id("bar")
        .variant(NavVariant::Bar)
        .brand(page("Blocks", "/"));
    vec![
        Block::Nav(Box::new(side().id("nav"))),
        Block::Nav(Box::new(bar)),
        Block::Nav(Box::new(side().id("drawer").phone(NavPhone::Drawer))),
        Block::Nav(Box::new(trail("trail", "Breadcrumb", short_trail()))),
        Block::Nav(Box::new(trail("path", "File path", deep_trail()))),
        Block::Nav(Box::new(agents())),
        Block::Sidebar(Box::new(side())),
    ]
}

fn agents() -> Nav {
    let claude = NavLink {
        current: Some(true),
        ..link("Claude", "✳", "#claude")
    };
    let codex = NavItem {
        muted: Some(Muted {
            tap: Some(Tap {
                action: Some("sign-in-codex".into()),
                ..Tap::default()
            }),
        }),
        ..item(link("Codex", "◎", "#codex"))
    };
    let groups = vec![NavGroup {
        title: Some("Agents".into()),
        links: vec![item(claude), codex],
        wide: None,
    }];
    Nav::new("Agents", groups).id("muted").empty("No agents yet")
}

fn level(label: &str, icon: Option<&str>, open: Option<&str>) -> NavCrumb {
    NavCrumb {
        label: label.into(),
        icon: icon.map(Into::into),
        tap: open.map(|o| Tap {
            open: Some(format!("#{o}")),
            ..Tap::default()
        }),
    }
}

fn trail(id: &str, label: &str, items: Vec<NavCrumb>) -> Nav {
    Nav::new(label, vec![]).id(id).variant(NavVariant::Trail).items(items)
}

fn short_trail() -> Vec<NavCrumb> {
    vec![
        level("Workspace", Some("home"), Some("workspace")),
        level("Blocks", None, Some("blocks")),
        level("CI & Gates", None, None),
    ]
}

fn deep_trail() -> Vec<NavCrumb> {
    vec![
        level("Workspace", Some("home"), Some("workspace")),
        level("Blocks", None, Some("blocks")),
        level("crates", Some("folder"), Some("crates")),
        level("blocks", Some("folder"), Some("crate")),
        level("src", Some("folder"), Some("src")),
        level("steps.rs", None, None),
    ]
}
