use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::kind::{Act, Block, Fields, Fit, Tone};

listed! { 26: Nav(Nav) = "nav", 37: #[doc = "The nav kind's side nav under its older name: write `nav`."] Sidebar(Nav) = "sidebar" }
old! { "sidebar" => "`nav`", gone: 4 }

words!(NavVariant { Side, Bar });
words!(NavPhone { Tabs, Labelled, Drawer });

wire! {
    /// A count on a link; the `bad` tone draws it as needing attention.
    pub struct NavBadge {
        count: u64,
        tone: Option<Tone>,
    }
}

wire! {
    /// A nav link: its label, page, glyph icon or image icon (a URL or data URI), badge and whether it is current.
    pub struct NavLink {
        label: String,
        href: String,
        icon: Option<String>,
        image: Option<String>,
        current: Option<bool>,
        badge: Option<NavBadge>,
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
    /// A group's row: a link, or with `children` a parent that opens to show its links.
    pub struct NavItem {
        label: String,
        href: Option<String>,
        icon: Option<String>,
        image: Option<String>,
        current: Option<bool>,
        badge: Option<NavBadge>,
        open: Option<bool>,
        children: Option<Vec<NavLink>>,
    }
}

wire! {
    /// A run of rows under an optional title.
    pub struct NavGroup {
        title: Option<String>,
        links: Vec<NavItem>,
    }
}

kind! {
    /// Navigation: a side nav (an icon rail that opens on hover or pin, whose footer items can link or open a `menu` popover above them; on a phone a bottom tab bar of icons, with `phone` "labelled" each icon over its label, or with `phone` "drawer" a ☰ in the screen's top bar that opens its groups and footer in a left drawer; `pinned` starts it pinned on wide screens until the user's own pin), or with `variant` "bar" one row of links.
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
    }
}

impl Nav {
    /// Whether it draws as one row of links.
    #[must_use]
    pub fn bar(&self) -> bool {
        self.variant == Some(NavVariant::Bar)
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

    fn unfit(&self) -> Option<String> {
        if !self.bar() {
            return None;
        }
        if self.pinned.is_some() {
            return Some("a bar with `pinned`".into());
        }
        if self.phone.is_some() {
            return Some("a bar with `phone`".into());
        }
        if self.groups.iter().flat_map(|g| &g.links).any(|l| l.children.is_some()) {
            return Some("a bar with `children` on an item".into());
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
        },
        NavGroup {
            title: Some("Work".into()),
            links: vec![projects, item(alerts)],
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
    }];
    let bar = Nav::new("site", groups)
        .id("bar")
        .variant(NavVariant::Bar)
        .brand(page("Blocks", "/"));
    vec![
        Block::Nav(Box::new(side().id("nav"))),
        Block::Nav(Box::new(bar)),
        Block::Nav(Box::new(side().id("drawer").phone(NavPhone::Drawer))),
        Block::Sidebar(Box::new(side())),
    ]
}
