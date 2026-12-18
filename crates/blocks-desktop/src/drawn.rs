use std::collections::BTreeMap;

use blocks_core::tree::Node;
use blocks_core::Media;
use egui::Rect;

use crate::act::Did;
use crate::island::Live;

/// What the last pass drew: the tree with rects, the block and action ids in order, and each id's place.
#[derive(Clone, Debug, PartialEq)]
pub struct Drawn {
    pub tree: Node,
    pub blocks: Vec<String>,
    pub actions: Vec<String>,
    pub hits: BTreeMap<String, Hit>,
}

/// Where a block was drawn, as `[x, y, width, height]`: its box, its tap target and its field, and whether it takes input.
#[derive(Clone, Debug, PartialEq)]
pub struct Hit {
    pub rect: [f64; 4],
    pub tap: Option<[f64; 4]>,
    pub field: Option<[f64; 4]>,
    pub live: bool,
}

impl Drawn {
    /// Where block `id`'s menu button `menu` was drawn, or with `entry` that entry of its open menu.
    pub fn menu(&self, id: &str, menu: &str, entry: Option<&str>) -> Option<&Hit> {
        self.hits.get(&menu_key(id, menu, entry))
    }
}

pub(crate) fn menu_key(id: &str, menu: &str, entry: Option<&str>) -> String {
    let entry = entry.map(|e| format!(" entry {e}")).unwrap_or_default();
    format!("{id} menu {menu}{entry}")
}

#[derive(Default)]
pub(crate) struct Rec {
    pub(crate) pending: Option<crate::act::Pending>,
    blocks: Vec<String>,
    actions: Vec<String>,
    hits: BTreeMap<String, Hit>,
    did: Vec<Did>,
    pub(crate) islands: Live,
    pub(crate) shown: Vec<Media>,
    pub(crate) opened: Option<usize>,
}

pub(crate) fn spot(r: Rect) -> [f64; 4] {
    [r.min.x, r.min.y, r.width(), r.height()].map(f64::from)
}

impl Rec {
    pub(crate) fn enter(&mut self, id: &str) {
        self.blocks.push(id.into());
    }

    pub(crate) fn action(&mut self, action: &str) {
        self.actions.push(action.into());
    }

    pub(crate) fn did(&mut self, d: Did) {
        self.did.push(d);
    }

    pub(crate) fn mark(&self) -> usize {
        self.did.len()
    }

    pub(crate) fn took(&mut self, mark: usize) -> bool {
        let new = self.did.len() > mark;
        self.did.truncate(mark);
        new
    }

    pub(crate) fn tap(&mut self, key: &str, r: Rect, live: bool) {
        self.spot(key, r, live).tap.get_or_insert(spot(r));
    }

    pub(crate) fn field(&mut self, key: &str, r: Rect, live: bool) {
        self.spot(key, r, live).field.get_or_insert(spot(r));
    }

    fn spot(&mut self, key: &str, r: Rect, live: bool) -> &mut Hit {
        self.hits.entry(key.into()).or_insert(Hit {
            rect: spot(r),
            tap: None,
            field: None,
            live,
        })
    }

    pub(crate) fn hit(&mut self, id: &str, rect: [f64; 4], live: bool) {
        let old = self.hits.get(id);
        let hit = Hit {
            rect,
            tap: old.and_then(|h| h.tap),
            field: old.and_then(|h| h.field),
            live,
        };
        self.hits.insert(id.into(), hit);
    }

    pub(crate) fn rect(&self, id: &str) -> Option<[f64; 4]> {
        self.hits.get(id).map(|h| h.rect)
    }

    pub(crate) fn done(self, tree: Node) -> (Drawn, Vec<Did>) {
        let drawn = Drawn {
            tree,
            blocks: self.blocks,
            actions: self.actions,
            hits: self.hits,
        };
        (drawn, self.did)
    }
}
