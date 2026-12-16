use std::fmt;

use serde::de::DeserializeOwned;
use serde::Serialize;
use serde_json::Value;

use crate::kind::{Block, Fields, Lane, Round, TableRow};
use crate::wire::{Child, Op};

/// Why an op or a frame does not fit the screen it is applied to.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ApplyError {
    NoBlock(String),
    NoList(String),
    Shape(String),
    Unknown,
}

impl fmt::Display for ApplyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoBlock(id) => write!(f, "no block `{id}`"),
            Self::NoList(id) => write!(f, "block `{id}` holds no list to insert into"),
            Self::Shape(why) => write!(f, "the edit does not fit: {why}"),
            Self::Unknown => write!(f, "an op this version does not know: ask for the whole screen"),
        }
    }
}

impl std::error::Error for ApplyError {}

trait Id {
    fn key(&self) -> Option<&str>;
}

impl Id for Block {
    fn key(&self) -> Option<&str> {
        self.id()
    }
}

impl Id for Lane {
    fn key(&self) -> Option<&str> {
        Some(&self.id)
    }
}

impl Id for Round {
    fn key(&self) -> Option<&str> {
        Some(&self.id)
    }
}

impl Id for TableRow {
    fn key(&self) -> Option<&str> {
        Some(&self.id)
    }
}

fn place<T: Id>(list: &mut Vec<T>, item: T, before: Option<&str>, after: Option<&str>) {
    let at = |id: Option<&str>| list.iter().position(|x| id.is_some() && x.key() == id);
    let i = at(before).or(at(after).map(|i| i + 1)).unwrap_or(list.len());
    list.insert(i, item);
}

fn pull<T: Id>(list: &mut Vec<T>, id: &str) -> bool {
    let Some(i) = list.iter().position(|x| x.key() == Some(id)) else {
        return false;
    };
    drop(list.remove(i));
    true
}

#[cfg(kani)]
mod proofs {
    use super::*;

    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    struct Item(u8);

    const KEYS: [&str; 4] = ["a", "b", "c", "d"];

    impl Id for Item {
        fn key(&self) -> Option<&str> {
            KEYS.get(usize::from(self.0)).copied()
        }
    }

    #[kani::proof]
    #[kani::unwind(8)]
    fn place_and_pull_round_trip() {
        let a: u8 = kani::any();
        let b: u8 = kani::any();
        let before_idx: u8 = kani::any();
        let after_idx: u8 = kani::any();
        kani::assume(a < 3 && b < 3 && a != b);
        kani::assume(before_idx <= 3 && after_idx <= 3);
        let before = (before_idx < 3).then(|| KEYS[usize::from(before_idx)]);
        let after = (after_idx < 3).then(|| KEYS[usize::from(after_idx)]);

        let base = vec![Item(a), Item(b)];
        let mut list = base.clone();
        place(&mut list, Item(3), before, after);
        assert_eq!(list.len(), 3);
        let pos = list.iter().position(|x| *x == Item(3)).unwrap();
        if let Some(bk) = before {
            if let Some(bi) = base.iter().position(|x| x.key() == Some(bk)) {
                assert_eq!(pos, bi);
            }
        } else if let Some(ak) = after {
            if let Some(ai) = base.iter().position(|x| x.key() == Some(ak)) {
                assert_eq!(pos, ai + 1);
            }
        } else {
            assert_eq!(pos, 2);
        }
        assert!(pull(&mut list, "d"));
        assert_eq!(list, base);
        assert!(!pull(&mut list, "d"));
    }
}

pub(crate) enum Spot<'a> {
    Block(&'a mut Block),
    Lane(&'a mut Lane),
    Round(&'a mut Round),
    Row(&'a mut TableRow),
}

#[cfg(any(test, feature = "schema"))]
pub(crate) const HOSTS: [(&str, &str); 15] = [
    ("screen", "blocks"),
    ("carousel", "blocks"),
    ("modal", "blocks"),
    ("sheet", "blocks"),
    ("section", "blocks"),
    ("card", "blocks"),
    ("message", "blocks"),
    ("tool", "blocks"),
    ("list", "rows"),
    ("scene", "lanes"),
    ("row", "rounds"),
    ("table", "rows"),
    ("tokens", "rows"),
    ("hover_card", "blocks"),
    ("steps", "blocks"),
];

#[cfg(any(test, feature = "schema"))]
pub(crate) const WALKED: [&str; 5] = ["blocks", "rows", "buttons", "rounds", "lanes"];

enum Kids<'a> {
    Blocks(&'a mut Vec<Block>),
    Lanes(&'a mut Vec<Lane>),
    Rounds(&'a mut Vec<Round>),
    Rows(&'a mut Vec<TableRow>),
}

impl Block {
    pub(crate) fn kids(&self) -> Option<&Vec<Block>> {
        match self {
            Self::Screen(b) => b.blocks.as_ref(),
            Self::Modal(b) | Self::Sheet(b) => Some(&b.blocks),
            Self::Section(b) => Some(&b.blocks),
            Self::Carousel(b) => Some(&b.blocks),
            Self::List(b) => Some(&b.rows),
            Self::Tokens(b) => Some(&b.rows),
            Self::Card(b) => b.blocks.as_ref(),
            Self::Message(b) => b.blocks.as_ref(),
            Self::Tool(b) => b.blocks.as_ref(),
            Self::HoverCard(b) => Some(&b.blocks),
            Self::Steps(b) => b.blocks.as_ref(),
            _ => None,
        }
    }

    pub(crate) fn with_lists_of(&self, from: &Block) -> Self {
        let mut b = self.clone();
        match (&mut b, from) {
            (Self::Screen(a), Self::Screen(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Modal(a), Self::Modal(o)) | (Self::Sheet(a), Self::Sheet(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Section(a), Self::Section(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Carousel(a), Self::Carousel(o)) => a.blocks.clone_from(&o.blocks),
            (Self::List(a), Self::List(o)) => a.rows.clone_from(&o.rows),
            (Self::Tokens(a), Self::Tokens(o)) => a.rows.clone_from(&o.rows),
            (Self::Card(a), Self::Card(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Message(a), Self::Message(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Tool(a), Self::Tool(o)) => a.blocks.clone_from(&o.blocks),
            (Self::HoverCard(a), Self::HoverCard(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Steps(a), Self::Steps(o)) => a.blocks.clone_from(&o.blocks),
            (Self::Text(a), Self::Text(o)) | (Self::Prose(a), Self::Prose(o)) => a.parts.clone_from(&o.parts),
            _ => {}
        }
        b
    }

    pub(crate) fn bare(&self) -> Self {
        let mut b = self.clone();
        if let Some(Kids::Blocks(kids)) = b.list() {
            kids.clear();
        }
        b
    }

    fn list(&mut self) -> Option<Kids<'_>> {
        Some(match self {
            Self::Screen(b) => Kids::Blocks(b.blocks.get_or_insert_with(Vec::new)),
            Self::Modal(b) | Self::Sheet(b) => Kids::Blocks(&mut b.blocks),
            Self::Section(b) => Kids::Blocks(&mut b.blocks),
            Self::Carousel(b) => Kids::Blocks(&mut b.blocks),
            Self::List(b) => Kids::Blocks(&mut b.rows),
            Self::Tokens(b) => Kids::Blocks(&mut b.rows),
            Self::Card(b) => Kids::Blocks(b.blocks.get_or_insert_with(Vec::new)),
            Self::Message(b) => Kids::Blocks(b.blocks.get_or_insert_with(Vec::new)),
            Self::Tool(b) => Kids::Blocks(b.blocks.get_or_insert_with(Vec::new)),
            Self::HoverCard(b) => Kids::Blocks(&mut b.blocks),
            Self::Steps(b) => Kids::Blocks(b.blocks.get_or_insert_with(Vec::new)),
            Self::Scene(b) => Kids::Lanes(b.lanes.get_or_insert_with(Vec::new)),
            Self::Row(b) => Kids::Rounds(b.rounds.get_or_insert_with(Vec::new)),
            Self::Table(b) => Kids::Rows(&mut b.rows),
            _ => return None,
        })
    }

    fn lists(&mut self) -> Vec<&mut Vec<Block>> {
        match self {
            Self::Screen(b) => b.blocks.iter_mut().collect(),
            Self::Modal(b) | Self::Sheet(b) => vec![&mut b.blocks],
            Self::Section(b) => vec![&mut b.blocks],
            Self::Carousel(b) => vec![&mut b.blocks],
            Self::List(b) => vec![&mut b.rows],
            Self::Tokens(b) => vec![&mut b.rows],
            Self::Card(b) => b.blocks.iter_mut().chain(b.buttons.iter_mut()).collect(),
            Self::Message(b) => b.blocks.iter_mut().collect(),
            Self::Tool(b) => b.blocks.iter_mut().collect(),
            Self::HoverCard(b) => vec![&mut b.blocks],
            Self::Steps(b) => b.blocks.iter_mut().collect(),
            Self::Row(b) => b
                .rounds
                .iter_mut()
                .flatten()
                .filter_map(|r| r.blocks.as_mut())
                .collect(),
            _ => vec![],
        }
    }

    fn walked(&self) -> Vec<&Block> {
        let mut kids: Vec<&Block> = self.kids().into_iter().flatten().collect();
        if let Self::Card(c) = self {
            kids.extend(c.buttons.iter().flatten());
        }
        if let Self::Row(r) = self {
            kids.extend(r.rounds.iter().flatten().filter_map(|x| x.blocks.as_ref()).flatten());
        }
        kids
    }

    pub(crate) fn get(&self, id: &str) -> Option<&Block> {
        if self.id() == Some(id) {
            return Some(self);
        }
        self.walked().into_iter().find_map(|b| b.get(id))
    }

    pub(crate) fn row(&self, id: &str) -> Option<&TableRow> {
        if let Self::Table(t) = self {
            return t.rows.iter().find(|r| r.id == id);
        }
        self.walked().into_iter().find_map(|b| b.row(id))
    }

    fn find(&mut self, id: &str) -> Option<&mut Block> {
        if self.id() == Some(id) {
            return Some(self);
        }
        self.lists().into_iter().flatten().find_map(|b| b.find(id))
    }

    fn spot(&mut self, id: &str) -> Option<Spot<'_>> {
        let has = |key: Option<&str>| key == Some(id);
        let here = match &*self {
            Self::Scene(s) => s.lanes.iter().flatten().any(|x| has(x.key())),
            Self::Row(r) => r.rounds.iter().flatten().any(|x| has(x.key())),
            Self::Table(_) => true,
            _ => false,
        };
        if !here {
            return self.lists().into_iter().flatten().find_map(|b| b.spot(id));
        }
        match self {
            Self::Scene(s) => s.lanes.iter_mut().flatten().find(|x| has(x.key())).map(Spot::Lane),
            Self::Row(r) => r.rounds.iter_mut().flatten().find(|x| has(x.key())).map(Spot::Round),
            Self::Table(t) => t.rows.iter_mut().find(|x| has(x.key())).map(Spot::Row),
            _ => None,
        }
    }

    fn drop_part(&mut self, id: &str) -> bool {
        let hit = match self {
            Self::Scene(s) => s.lanes.as_mut().is_some_and(|l| pull(l, id)),
            Self::Row(r) => r.rounds.as_mut().is_some_and(|l| pull(l, id)),
            Self::Table(t) => pull(&mut t.rows, id),
            _ => false,
        };
        hit || self.lists().into_iter().flatten().any(|b| b.drop_part(id))
    }

    fn take(&mut self, id: &str) -> Option<Block> {
        for list in self.lists() {
            if let Some(i) = list.iter().position(|b| b.id() == Some(id)) {
                return Some(list.remove(i));
            }
            if let Some(b) = list.iter_mut().find_map(|b| b.take(id)) {
                return Some(b);
            }
        }
        None
    }
}

fn merge<T: Serialize + DeserializeOwned>(b: &mut T, fields: &Fields) -> Result<(), ApplyError> {
    let shape = |e: serde_json::Error| ApplyError::Shape(e.to_string());
    let mut v = serde_json::to_value(&*b).map_err(shape)?;
    merge_value(&mut v, fields);
    *b = serde_json::from_value(v).map_err(shape)?;
    Ok(())
}

pub(crate) fn merge_value(v: &mut Value, fields: &Fields) {
    if let Value::Object(o) = v {
        for (k, x) in fields {
            if x.is_null() {
                o.remove(k);
            } else {
                o.insert(k.clone(), x.clone());
            }
        }
    }
}

fn insert(
    root: &mut Block,
    into: &str,
    child: Child,
    before: Option<&str>,
    after: Option<&str>,
) -> Result<(), ApplyError> {
    let host = root.find(into).ok_or_else(|| ApplyError::NoBlock(into.into()))?;
    match (host.list(), child) {
        (Some(Kids::Blocks(l)), Child::Block(b)) => place(l, b, before, after),
        (Some(Kids::Lanes(l)), Child::Lane(x)) => place(l, *x, before, after),
        (Some(Kids::Rounds(l)), Child::Round(x)) => place(l, *x, before, after),
        (Some(Kids::Rows(l)), Child::TableRow(x)) => place(l, *x, before, after),
        (None, _) => return Err(ApplyError::NoList(into.into())),
        _ => return Err(ApplyError::Shape(format!("`{into}` holds another kind of child"))),
    }
    Ok(())
}

fn replace(root: &mut Block, id: &str, child: &Child) -> Result<(), ApplyError> {
    let other = || ApplyError::Shape(format!("`{id}` is another kind of child"));
    if let Some(b) = root.find(id) {
        let Child::Block(new) = child else { return Err(other()) };
        b.clone_from(new);
        return Ok(());
    }
    match (root.spot(id).ok_or_else(|| ApplyError::NoBlock(id.into()))?, child) {
        (Spot::Lane(x), Child::Lane(new)) => x.clone_from(new),
        (Spot::Round(x), Child::Round(new)) => x.clone_from(new),
        (Spot::Row(x), Child::TableRow(new)) => x.clone_from(new),
        _ => return Err(other()),
    }
    Ok(())
}

/// Applies `ops` in order; on an error the ops before it stay applied; `badge` sets a screen's badge, `dot` leaves the screen as is.
pub fn apply(root: &mut Block, ops: &[Op]) -> Result<(), ApplyError> {
    apply_with(root, ops, |spot, fields| match spot {
        Spot::Block(b) => merge(b, fields),
        Spot::Lane(x) => merge(x, fields),
        Spot::Round(x) => merge(x, fields),
        Spot::Row(x) => merge(x, fields),
    })
}

pub(crate) fn apply_with(
    root: &mut Block,
    ops: &[Op],
    mut merge_at: impl FnMut(Spot<'_>, &Fields) -> Result<(), ApplyError>,
) -> Result<(), ApplyError> {
    let no = |id: &str| ApplyError::NoBlock(id.into());
    for op in ops {
        match op {
            Op::Merge { id, fields } => {
                let spot = match root.find(id) {
                    Some(b) => Spot::Block(b),
                    None => root.spot(id).ok_or_else(|| no(id))?,
                };
                merge_at(spot, fields)?;
            }
            Op::Insert {
                into,
                before,
                after,
                block,
            } => insert(root, into, block.clone(), before.as_deref(), after.as_deref())?,
            Op::Move { id, into, before } => {
                let b = root.take(id).ok_or_else(|| no(id))?;
                insert(root, into, Child::Block(b), before.as_deref(), None)?;
            }
            Op::Remove { id } => {
                if root.take(id).is_none() && !root.drop_part(id) {
                    return Err(no(id));
                }
            }
            Op::Replace { id, block } => replace(root, id, block)?,
            Op::Append { id, keep, parts, text } => match root.find(id) {
                Some(Block::Text(p) | Block::Prose(p)) if p.parts.is_some() => {
                    p.grow(*keep, parts, text).map_err(ApplyError::Shape)?;
                }
                Some(_) => return Err(ApplyError::Shape(format!("`{id}` is no text with parts"))),
                None => return Err(no(id)),
            },
            Op::Points { id, series, drop, x, y } => match root.find(id).map(Block::plot_mut) {
                Some(Some(p)) => p.grow(series, *drop, x, y).map_err(ApplyError::Shape)?,
                Some(_) => return Err(ApplyError::Shape(format!("`{id}` is no plot"))),
                None => return Err(no(id)),
            },
            Op::Paint(p) => match root.find(&p.id) {
                Some(Block::Terminal(t)) => t.paint(p).map_err(ApplyError::Shape)?,
                Some(_) => return Err(ApplyError::Shape(format!("`{}` is no terminal", p.id))),
                None => return Err(no(&p.id)),
            },
            Op::Badge { count } => {
                if let Block::Screen(s) = root {
                    s.badge = Some(*count);
                }
            }
            Op::Dot { .. } => {}
            Op::Screen { screen } => root.clone_from(screen),
            Op::Unknown => return Err(ApplyError::Unknown),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use serde_json::Value;

    use super::{Kids, HOSTS, WALKED};
    use crate::kind::{samples, Block, Lane, Round, TableRow, Text};

    fn len(v: &Value, key: &str) -> usize {
        v.get(key).and_then(Value::as_array).map_or(0, Vec::len)
    }

    fn grown(b: &mut Block) -> bool {
        let id = String::from("added");
        match b.list() {
            Some(Kids::Blocks(l)) => l.push(Block::Text(Box::new(Text::new().id(id)))),
            Some(Kids::Lanes(l)) => l.push(Lane { id, ..Lane::default() }),
            Some(Kids::Rounds(l)) => l.push(Round { id, ..Round::default() }),
            Some(Kids::Rows(l)) => l.push(TableRow {
                id,
                ..TableRow::default()
            }),
            None => return false,
        }
        true
    }

    fn ids(v: &Value, walked: bool, out: &mut Vec<(String, bool)>) {
        let Value::Object(o) = v else { return };
        for (key, x) in o {
            let under = walked && WALKED.contains(&key.as_str());
            for item in x.as_array().into_iter().flatten() {
                if let Some(id) = item.get("id").and_then(Value::as_str) {
                    out.push((id.into(), under));
                }
                ids(item, under, out);
            }
            if x.is_object() {
                ids(x, false, out);
            }
        }
    }

    #[test]
    fn hosts_and_walked_are_where_each_kind_keeps_its_children() -> serde_json::Result<()> {
        let mut grew = vec![];
        for (kind, b) in samples() {
            let host = HOSTS.iter().find(|(k, _)| *k == kind).map(|(_, key)| *key);
            assert_eq!(b.clone().list().is_some(), host.is_some(), "{kind}: list against HOSTS");
            let before = serde_json::to_value(&b)?;
            let mut more = b.clone();
            if let Some(key) = host.filter(|_| grown(&mut more)) {
                let after = serde_json::to_value(&more)?;
                assert_eq!(len(&after, key), len(&before, key) + 1, "{kind}: list is not `{key}`");
                grew.push(kind);
            }
            let mut found = vec![];
            ids(&serde_json::to_value(&more)?, true, &mut found);
            for (id, walked) in found.into_iter().filter(|(id, _)| more.id() != Some(id)) {
                let mut b = more.clone();
                let hit = b.find(&id).is_some() || b.spot(&id).is_some();
                assert_eq!(hit, walked, "{kind}: `{id}` found by patch against under WALKED");
            }
        }
        for (kind, _) in HOSTS {
            assert!(grew.contains(&kind), "no {kind} sample");
        }
        Ok(())
    }
}
