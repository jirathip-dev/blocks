use serde::{Deserialize, Serialize};

use crate::kind::{Block, Fallback, Fit, Screen};

listed! { 49: Skeleton(Skeleton) = "skeleton" }

words!(SkeletonVariant {
    Line,
    Text,
    Rect,
    Circle,
    Card,
    List,
    Table
});
words!(SkeletonWidth { Xs, Sm, Md, Lg, Full });
words!(SkeletonHeight { Xs, Sm, Md, Lg, Xl });

kind! {
    /// A loading placeholder in the shape of what is coming: a `line`, ragged `text` of `lines`, a `rect`, a `circle`, a `card`, a `list` of `rows` or a `table` of `rows` by `columns`; `width` and `height` are scale steps, a soft shimmer sweeps it unless motion is reduced, and `label` names it for screen readers (default "Loading…").
    pub struct Skeleton {
        id: Option<String>,
        variant: Option<SkeletonVariant>,
        lines: Option<u8>,
        rows: Option<u8>,
        columns: Option<u8>,
        width: Option<SkeletonWidth>,
        height: Option<SkeletonHeight>,
        label: Option<String>,
    }
}

/// What a skeleton with no `label` is named.
pub const LOADING: &str = "Loading…";

/// How many columns a `table` skeleton with no `columns` draws.
pub const COLUMNS: u8 = 4;

impl SkeletonVariant {
    /// How many text lines it draws with no `lines`: 3 for `text`, 2 for `card`, 1 otherwise.
    #[must_use]
    pub fn lines(&self) -> u8 {
        match self {
            Self::Text => 3,
            Self::Card => 2,
            _ => 1,
        }
    }

    /// How many rows it draws with no `rows`: 5 for a table, 4 otherwise.
    #[must_use]
    pub fn rows(&self) -> u8 {
        if *self == Self::Table {
            5
        } else {
            4
        }
    }
}

impl Skeleton {
    fn unfit(&self) -> Option<String> {
        let over = |n: Option<u8>, max: u8, what: &str| {
            n.filter(|n| *n == 0 || *n > max)
                .map(|n| format!("{n} {what}: a skeleton has 1 to {max}"))
        };
        if self.label.as_deref() == Some("") {
            return Some("an empty label".into());
        }
        over(self.lines, 12, "lines")
            .or_else(|| over(self.rows, 20, "rows"))
            .or_else(|| over(self.columns, 8, "columns"))
    }

    fn plain(&self) -> Fallback {
        Fallback {
            title: self.label.clone().unwrap_or_else(|| LOADING.into()),
            ..Fallback::default()
        }
    }
}

impl Fit for Skeleton {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::plain);
}

impl Screen {
    /// A screen still loading: its `title` over `blocks`, skeletons in the shape of what is coming.
    #[must_use]
    pub fn loading(title: &str, blocks: Vec<Block>) -> Self {
        Screen::new().title(title).blocks(blocks)
    }
}

pub(super) fn sample() -> Vec<Block> {
    let text = Skeleton::new().id("summary").variant(SkeletonVariant::Text);
    let card = Skeleton::new().id("card").variant(SkeletonVariant::Card).label("Loading the build");
    let list = Skeleton::new().id("lanes").variant(SkeletonVariant::List).rows(3_u8).label("Loading lanes");
    let table = Skeleton::new().id("runs").variant(SkeletonVariant::Table).rows(3_u8).columns(4_u8);
    [text, card, list, table].into_iter().map(|s| Block::Skeleton(Box::new(s))).collect()
}
