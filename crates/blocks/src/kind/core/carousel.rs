use serde::{Deserialize, Serialize};

use crate::kind::sample::text;
use crate::kind::{Block, Card, Fit, Shown, Stat, Tile, Tone};

listed! { 52: Carousel(Carousel) = "carousel" }

words!(CarouselWidth {
    Compact,
    Medium,
    Wide,
    Full
});

words!(CarouselIndicator { None, Dots, Counter });

kind! {
    /// A horizontal snap-scrolling strip of child blocks (cards, stats, charts, media): `item_width` sizes each slide (default `"medium"`), `peek` shows the edge of the next one, edges fade while more lies past them, ‹ › buttons and the arrow, Home and End keys step through it on a wide screen and a swipe on a phone, and `indicators` draws dots (a counter past eight slides) or a `k / n` counter under it; with no blocks it shows `empty`.
    pub struct Carousel {
        id: Option<String>,
        label: Option<String>,
        blocks: Vec<Block>,
        item_width: Option<CarouselWidth>,
        peek: Option<bool>,
        indicators: Option<CarouselIndicator>,
        empty: Option<String>,
    }
}

impl Carousel {
    /// Past this many slides `dots` draw as a counter.
    pub const MAX_DOTS: usize = 8;

    /// The indicator drawn: `indicators` (default dots), dots past `MAX_DOTS` slides drawn as a counter, none for one slide or less.
    #[must_use]
    pub fn indicator(&self) -> CarouselIndicator {
        match self.indicators.clone().unwrap_or(CarouselIndicator::Dots) {
            _ if self.blocks.len() < 2 => CarouselIndicator::None,
            CarouselIndicator::Dots if self.blocks.len() > Self::MAX_DOTS => CarouselIndicator::Counter,
            i => i,
        }
    }

    /// The region's accessible name, as every block's: its label, else its id, else "carousel".
    #[must_use]
    pub fn name_text(&self) -> &str {
        [&self.label, &self.id]
            .into_iter()
            .find_map(|s| s.as_deref().filter(|s| !s.is_empty()))
            .unwrap_or("carousel")
    }

    fn unfit(&self) -> Option<String> {
        self.blocks.iter().find_map(|b| match b {
            Block::Carousel(_) | Block::Screen(_) | Block::Modal(_) | Block::Sheet(_) | Block::Nav(_) | Block::Sidebar(_) => {
                Some(format!("a `{}` inside a carousel", b.kind()))
            }
            _ => None,
        })
    }
}

impl Fit for Carousel {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
}

fn region(id: &str, name: &str, p99: &str, tone: Tone, note: &str) -> Block {
    let tile = |label: &str, value: &str, tone: Option<Tone>| Tile {
        label: label.into(),
        value: value.into(),
        tone,
        ..Tile::default()
    };
    let figures = Stat::new()
        .id(format!("{id}-figures"))
        .items(vec![tile("p99", p99, Some(tone)), tile("errors", "0.02%", None)]);
    Block::Card(Box::new(
        Card::new()
            .id(id)
            .title(name)
            .meta(Shown::Text(note.into()))
            .blocks(vec![Block::Stat(Box::new(figures))]),
    ))
}

pub(super) fn sample() -> Vec<Block> {
    let slides = vec![
        region("eu-west", "eu-west-1", "84 ms", Tone::Ok, "Canary healthy"),
        region("us-east", "us-east-1", "142 ms", Tone::Warn, "Draining pool"),
        region("ap-south", "ap-southeast-1", "96 ms", Tone::Ok, "Queued"),
        text("carousel-note", "Each region rolls out after the one before it."),
    ];
    vec![Block::Carousel(Box::new(
        Carousel::new(slides).id("regions").label("Regional deployments").peek(true),
    ))]
}

#[cfg(test)]
mod tests {
    use super::{Carousel, CarouselIndicator};
    use crate::kind::sample::text;
    use crate::kind::{Block, List, ListStyle, Part, Row, Span, Text, Toned};

    fn slides(n: usize) -> Vec<Block> {
        (0..n).map(|i| text(&format!("s{i}"), "x")).collect()
    }

    fn carousel(n: usize, indicators: Option<CarouselIndicator>) -> Carousel {
        let c = Carousel::new(slides(n)).id("c");
        match indicators {
            Some(i) => c.indicators(i),
            None => c,
        }
    }

    #[test]
    fn dots_turn_into_a_counter_past_eight_slides_and_vanish_under_two() {
        assert_eq!(carousel(8, None).indicator(), CarouselIndicator::Dots);
        assert_eq!(carousel(9, None).indicator(), CarouselIndicator::Counter);
        assert_eq!(carousel(3, Some(CarouselIndicator::Counter)).indicator(), CarouselIndicator::Counter);
        assert_eq!(carousel(9, Some(CarouselIndicator::None)).indicator(), CarouselIndicator::None);
        assert_eq!(carousel(1, Some(CarouselIndicator::Dots)).indicator(), CarouselIndicator::None);
        assert_eq!(carousel(0, None).name_text(), "c");
    }

    #[test]
    fn a_carousel_refuses_a_carousel_screen_modal_or_nav_inside() {
        let sample = |kind: &str| crate::kind::samples().into_iter().find(|(k, _)| *k == kind).unwrap().1;
        for kind in ["carousel", "modal", "nav", "screen"] {
            let why = Block::Carousel(Box::new(Carousel::new(vec![sample(kind)]))).unfit();
            assert!(why.is_some_and(|w| w.contains("inside a carousel")), "{kind}");
        }
        assert_eq!(Block::Carousel(Box::new(carousel(2, None))).unfit(), None);
    }

    #[test]
    fn a_citation_counts_from_one_and_a_source_needs_a_title() {
        let cited = |n: u32| {
            let spans = vec![
                Span {
                    text: "a".into(),
                    ..Span::default()
                },
                Span {
                    text: "[n]".into(),
                    cite: Some(n),
                    ..Span::default()
                },
            ];
            Block::Text(Box::new(Text::new().sources("src").parts(vec![Part::Para { spans }])))
        };
        assert_eq!(cited(1).unfit(), None);
        assert!(cited(0).unfit().is_some_and(|w| w.contains("cite: 0")));
        assert!(Block::Text(Box::new(Text::new().sources("src").markdown("a"))).unfit().is_some());
        let sources = |title: &str| {
            let row = Row::new(title).subtitle(Toned::Text("a.rs:1".into()));
            Block::List(Box::new(List::new(vec![Block::Row(Box::new(row))]).style(ListStyle::Sources)))
        };
        assert_eq!(sources("Prose").unfit(), None);
        assert!(sources(" ").unfit().is_some_and(|w| w.contains("no title")));
    }
}
