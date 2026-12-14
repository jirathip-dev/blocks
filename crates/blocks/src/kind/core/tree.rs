use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, Fallback, Fit, Label, More, Page, Tap, Tone, Toned};

listed! { 50: Tree(Tree) = "tree" }

words!(Density { Default, Compact });

wire! {
    /// A tree's filter box: typing filters the nodes by label and subtitle in place, and with `action` sends `{ q }` too.
    pub struct TreeSearch {
        placeholder: Option<String>,
        value: Option<String>,
        action: Option<String>,
    }
}

wire! {
    /// One node of a tree: a branch when it has `children` or `more` (children still to load), else a leaf; `expanded` shows its children, `selected` highlights it, `tap` runs on Enter, and `actions` holds at most two buttons and one menu.
    pub struct TreeItem {
        id: String,
        label: String,
        subtitle: Option<Toned>,
        icon: Option<String>,
        badge: Option<Label>,
        tone: Option<Tone>,
        children: Option<Vec<TreeItem>>,
        expanded: Option<bool>,
        selected: Option<bool>,
        tap: Option<Tap>,
        actions: Option<Vec<Act>>,
        more: Option<More>,
    }
}

kind! {
    /// Nested nodes drawn with indent guide lines and chevrons that expand and collapse at once on the client, sending `toggle` with `{ id, open }` when it is set; arrow keys move, open and close, Home and End jump, Enter and Space run a node's tap; a branch's `more` loads its next children with `{ cursor, parent }`; `search` filters in place, and `empty` shows when no node is left.
    pub struct Tree {
        id: Option<String>,
        title: Option<String>,
        nodes: Vec<TreeItem>,
        search: Option<TreeSearch>,
        toggle: Option<String>,
        density: Option<Density>,
        empty: Option<String>,
    }
}


impl TreeItem {
    /// A leaf with this id and label.
    #[must_use]
    pub fn new(id: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            ..Self::default()
        }
    }

    /// The same node as a branch holding `children`.
    #[must_use]
    pub fn branch(mut self, children: Vec<Self>) -> Self {
        self.children = Some(children);
        self
    }

    /// Whether it opens: it has children, or children still to load.
    #[must_use]
    pub fn is_branch(&self) -> bool {
        self.children.is_some() || self.more.is_some()
    }

    /// Its children, none for a leaf.
    #[must_use]
    pub fn kids(&self) -> &[Self] {
        self.children.as_deref().unwrap_or_default()
    }
}

fn walk<'a>(nodes: &'a [TreeItem], out: &mut Vec<&'a TreeItem>) {
    for n in nodes {
        out.push(n);
        walk(n.kids(), out);
    }
}

fn acts(n: &TreeItem) -> Option<String> {
    let acts = n.actions.as_deref().unwrap_or_default();
    let menus = acts.iter().filter(|a| a.menu.as_deref().is_some_and(|m| !m.is_empty())).count();
    let buttons = acts.len() - menus;
    let at = &n.id;
    (buttons > Tree::BUTTONS)
        .then(|| format!("node {at}: {buttons} action buttons, at most {}", Tree::BUTTONS))
        .or_else(|| (menus > 1).then(|| format!("node {at}: {menus} action menus, at most one")))
}

impl Tree {
    /// The text it shows with no `empty` set.
    pub const EMPTY: &str = "Nothing here";

    /// At most this many action buttons on a node, besides one menu.
    pub const BUTTONS: usize = 2;

    /// Every node, depth first.
    #[must_use]
    pub fn all(&self) -> Vec<&TreeItem> {
        let mut out = vec![];
        walk(&self.nodes, &mut out);
        out
    }

    /// The text it shows with no node to show.
    #[must_use]
    pub fn empty_text(&self) -> &str {
        self.empty.as_deref().filter(|s| !s.is_empty()).unwrap_or(Self::EMPTY)
    }

    /// Why the tree is unfit to send: a node with no id or label, two nodes sharing an id, or too many actions on one.
    #[must_use]
    pub fn unfit(&self) -> Option<String> {
        let all = self.all();
        let mut seen = BTreeSet::new();
        all.iter().find_map(|n| {
            if n.id.is_empty() {
                return Some(format!("a node with no id: {}", n.label));
            }
            if n.label.is_empty() {
                return Some(format!("node {}: no label", n.id));
            }
            if !seen.insert(n.id.as_str()) {
                return Some(format!("two nodes share the id {}", n.id));
            }
            acts(n)
        })
    }

    /// What a client with no tree draws: its title over the top nodes' labels.
    #[must_use]
    pub fn fallback(&self) -> Fallback {
        let top: Vec<&str> = self.nodes.iter().map(|n| n.label.as_str()).collect();
        Fallback {
            title: self.title.clone().unwrap_or_else(|| "Tree".into()),
            subtitle: Some(if top.is_empty() { self.empty_text().into() } else { top.join(" · ") }),
            tap: None,
        }
    }
}

impl Fit for Tree {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::fallback);
}

fn leaf(id: &str, label: &str, subtitle: &str) -> TreeItem {
    let n = TreeItem::new(id, label);
    if subtitle.is_empty() {
        n
    } else {
        TreeItem {
            subtitle: Some(subtitle.into()),
            ..n
        }
    }
}

fn folder(id: &str, label: &str, open: bool, children: Vec<TreeItem>) -> TreeItem {
    TreeItem {
        icon: Some("folder".into()),
        expanded: open.then_some(true),
        ..TreeItem::new(id, label).branch(children)
    }
}

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn picked() -> TreeItem {
    let open = Tap {
        action: Some("open".into()),
        ..Tap::default()
    };
    TreeItem {
        selected: Some(true),
        tap: Some(open),
        badge: Some(Label {
            text: "new".into(),
            tone: Some(Tone::Info),
            ..Label::default()
        }),
        actions: Some(vec![
            act("Inspect", "inspect"),
            Act {
                icon: Some("more".into()),
                menu: Some(vec![
                    act("Rename", "rename"),
                    Act {
                        tone: Some(Tone::Bad),
                        ..act("Delete", "delete")
                    },
                ]),
                label: "More".into(),
                ..Act::default()
            },
        ]),
        ..leaf("tree-rs", "tree.rs", "Hierarchical explorer")
    }
}

fn explorer() -> Tree {
    let kind = TreeItem {
        more: Some(More::Page(Page {
            action: "load".into(),
            cursor: "kind-2".into(),
        })),
        ..folder(
            "kind",
            "kind",
            true,
            vec![picked(), leaf("feed-rs", "feed.rs", "Activity feed"), leaf("list-rs", "list.rs", "")],
        )
    };
    let ci = TreeItem {
        tone: Some(Tone::Bad),
        subtitle: Some(Toned::Label(Label {
            text: "2 failing".into(),
            tone: Some(Tone::Bad),
            ..Label::default()
        })),
        ..leaf("ci", "ci.yml", "")
    };
    let nodes = vec![
        folder(
            "crates",
            "crates",
            true,
            vec![
                folder(
                    "blocks",
                    "blocks",
                    true,
                    vec![folder("src", "src", true, vec![kind, leaf("lib-rs", "lib.rs", "")])],
                ),
                folder("desktop", "blocks-desktop", false, vec![leaf("desk-lib", "lib.rs", "")]),
            ],
        ),
        folder("workflows", "workflows", true, vec![ci, leaf("release", "release.yml", "")]),
        leaf("readme", "README.md", "Start here"),
    ];
    Tree::new(nodes)
        .id("files")
        .title("Repository")
        .toggle("toggle")
        .search(TreeSearch {
            placeholder: Some("Filter files".into()),
            ..TreeSearch::default()
        })
        .empty("No file matches")
}

fn fleet() -> Tree {
    let lane = |id: &str, label: &str, tone: Tone, sel: bool| TreeItem {
        tone: Some(tone),
        selected: sel.then_some(true),
        ..TreeItem::new(id, label)
    };
    let repo = |id: &str, label: &str, open: bool, kids: Vec<TreeItem>| TreeItem {
        icon: Some("grid".into()),
        expanded: open.then_some(true),
        ..TreeItem::new(id, label).branch(kids)
    };
    let nodes = vec![
        TreeItem {
            more: Some(More::Page(Page {
                action: "load".into(),
                cursor: "idle".into(),
            })),
            ..repo(
                "conductor",
                "conductor",
                true,
                vec![
                    lane("impl-2959", "impl-2959", Tone::Working, true),
                    lane("rev-2960", "rev-2960", Tone::Needs, false),
                    lane("fix-2961", "fix-2961", Tone::Fail, false),
                ],
            )
        },
        repo("blocks", "blocks", false, vec![lane("impl-1137", "impl-1137", Tone::Working, false)]),
    ];
    Tree::new(nodes).id("fleet").title("Fleet").density(Density::Compact)
}

pub(super) fn sample() -> Vec<Block> {
    [explorer(), fleet()].into_iter().map(|t| Block::Tree(Box::new(t))).collect()
}

#[cfg(test)]
mod tests {
    use super::{explorer, Tree, TreeItem};
    use crate::kind::Act;

    #[test]
    fn a_tree_refuses_a_shared_id_an_empty_label_and_too_many_buttons() {
        assert_eq!(explorer().unfit(), None);
        let twice = Tree::new(vec![TreeItem::new("a", "A").branch(vec![TreeItem::new("a", "B")])]);
        assert_eq!(twice.unfit().as_deref(), Some("two nodes share the id a"));
        let bare = Tree::new(vec![TreeItem::new("a", "")]);
        assert_eq!(bare.unfit().as_deref(), Some("node a: no label"));
        let act = |l: &str| Act {
            label: l.into(),
            action: Some(l.into()),
            ..Act::default()
        };
        let busy = Tree::new(vec![TreeItem {
            actions: Some(vec![act("a"), act("b"), act("c")]),
            ..TreeItem::new("x", "X")
        }]);
        assert_eq!(busy.unfit().as_deref(), Some("node x: 3 action buttons, at most 2"));
    }

    #[test]
    fn a_node_is_a_branch_with_children_or_more_to_load() {
        let t = explorer();
        let all = t.all();
        let by = |id: &str| all.iter().find(|n| n.id == id).unwrap();
        assert!(by("crates").is_branch());
        assert!(!by("readme").is_branch());
        assert!(by("kind").more.is_some());
        assert_eq!(t.fallback().subtitle.as_deref(), Some("crates · workflows · README.md"));
    }
}
