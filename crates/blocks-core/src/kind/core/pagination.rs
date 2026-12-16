
use crate::kind::{Block, Fields, Fit, Tap};

listed! { 50: Pagination(Pagination) = "pagination" }

kind! {
    /// A pager: the current `page` of `pages` (or of `total` items at `per_page`, default 20), prev and next, a seven-slot window of page numbers and an optional page-size picker; a pick sends `action` with `values.page` and `values.per_page`, writes `page` to the local state `name`, or fills `{page}` and `{per_page}` in `tap`.
    pub struct Pagination {
        id: Option<String>,
        page: u32,
        pages: Option<u32>,
        total: Option<u64>,
        per_page: Option<u32>,
        sizes: Option<Vec<u32>>,
        action: Option<String>,
        values: Option<Fields>,
        name: Option<String>,
        tap: Option<Tap>,
        label: Option<String>,
    }
}

/// One of a pager's seven slots: a page number or a gap.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PageSlot {
    Page(u32),
    Gap,
}

const PER_PAGE: u32 = 20;

/// The seven-slot window over `pages` at `page`: every page when there are seven or fewer, else `1 … 4 5 6 … 20` with the ends fixed.
#[must_use]
pub fn page_window(page: u32, pages: u32) -> Vec<PageSlot> {
    let n = pages.max(1);
    let cur = page.clamp(1, n);
    if n <= 7 {
        return (1..=n).map(PageSlot::Page).collect();
    }
    let mid: Vec<u32> = if cur <= 4 {
        (2..=5).collect()
    } else if cur >= n - 3 {
        (n - 4..n).collect()
    } else {
        (cur - 1..=cur + 1).collect()
    };
    let mut out = vec![PageSlot::Page(1)];
    if mid.first().is_some_and(|f| *f > 2) {
        out.push(PageSlot::Gap);
    }
    out.extend(mid.into_iter().map(PageSlot::Page));
    if out.last().is_some_and(|l| *l != PageSlot::Page(n - 1)) {
        out.push(PageSlot::Gap);
    }
    out.push(PageSlot::Page(n));
    out
}

impl Pagination {
    /// The items a page holds: `per_page`, else 20.
    #[must_use]
    pub fn size(&self) -> u32 {
        self.per_page.filter(|p| *p > 0).unwrap_or(PER_PAGE)
    }

    /// How many pages: `pages`, else `total` over the page size, at least 1.
    #[must_use]
    pub fn count(&self) -> u32 {
        let from_total = self.total.map(|t| u32::try_from(t.div_ceil(u64::from(self.size()))).unwrap_or(u32::MAX));
        self.pages.or(from_total).unwrap_or(1).max(1)
    }

    /// The current page, inside `1..=count()`.
    #[must_use]
    pub fn at(&self) -> u32 {
        self.page.clamp(1, self.count())
    }

    /// The seven-slot window at the current page.
    #[must_use]
    pub fn slots(&self) -> Vec<PageSlot> {
        page_window(self.at(), self.count())
    }

    /// The nav's accessible name: its label, else "Pagination".
    #[must_use]
    pub fn name_text(&self) -> &str {
        self.label.as_deref().filter(|s| !s.trim().is_empty()).unwrap_or("Pagination")
    }

    /// The compact readout, `Page 5 of 20`.
    #[must_use]
    pub fn of(&self) -> String {
        format!("Page {} of {}", self.at(), self.count())
    }

    /// The range readout, `81–100 of 384` with a `total`, else the compact one.
    #[must_use]
    pub fn range(&self) -> String {
        let Some(total) = self.total else {
            return self.of();
        };
        let size = u64::from(self.size());
        let first = (u64::from(self.at()) - 1) * size + 1;
        if total == 0 {
            return "0 of 0".into();
        }
        format!("{}–{} of {total}", first.min(total), (first + size - 1).min(total))
    }

    fn unfit(&self) -> Option<String> {
        let sizes = self.sizes.as_deref();
        let why = if self.page == 0 {
            "a pager's page 0: pages count from 1"
        } else if self.pages == Some(0) {
            "a pager with 0 pages"
        } else if self.per_page == Some(0) {
            "a pager's per_page of 0"
        } else if sizes.is_some_and(|s| s.is_empty() || s.contains(&0)) {
            "a pager's sizes empty or with a 0"
        } else if self.pages.is_none() && self.total.is_none() {
            "a pager with neither pages nor total"
        } else if self.action.is_none() && self.name.is_none() && self.tap.is_none() {
            "a pager with no action, name or tap"
        } else {
            return None;
        };
        Some(why.into())
    }

}

impl Fit for Pagination {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

pub(super) fn sample() -> Vec<Block> {
    let issues = Pagination::new(5u32)
        .id("issues")
        .total(384u64)
        .per_page(20u32)
        .sizes(vec![20, 50, 100])
        .action("page")
        .label("Issue pages");
    let start = Pagination::new(1u32).id("start").pages(200u32).name("page").label("Pages");
    let end = Pagination::new(20u32).id("end").pages(20u32).label("Result pages").tap(Tap {
        open: Some("#page-{page}".into()),
        ..Tap::default()
    });
    [issues, start, end].into_iter().map(|p| Block::Pagination(Box::new(p))).collect()
}

#[cfg(test)]
mod tests {
    use super::{page_window, PageSlot};

    fn shape(page: u32, pages: u32) -> String {
        page_window(page, pages)
            .iter()
            .map(|s| match s {
                PageSlot::Page(p) => p.to_string(),
                PageSlot::Gap => "…".into(),
            })
            .collect::<Vec<_>>()
            .join(" ")
    }

    #[test]
    fn the_window_is_seven_slots_past_seven_pages() {
        assert_eq!(shape(1, 5), "1 2 3 4 5");
        assert_eq!(shape(1, 20), "1 2 3 4 5 … 20");
        assert_eq!(shape(4, 20), "1 2 3 4 5 … 20");
        assert_eq!(shape(5, 20), "1 … 4 5 6 … 20");
        assert_eq!(shape(17, 20), "1 … 16 17 18 19 20");
        assert_eq!(shape(20, 20), "1 … 16 17 18 19 20");
        assert_eq!(shape(4, 8), "1 2 3 4 5 … 8");
        assert_eq!(shape(5, 8), "1 … 4 5 6 7 8");
        for n in 8..40 {
            for p in 1..=n {
                assert_eq!(page_window(p, n).len(), 7, "{p} of {n}");
            }
        }
    }
}
