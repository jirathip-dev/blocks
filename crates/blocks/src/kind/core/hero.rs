use serde::{Deserialize, Serialize};

use crate::kind::{Act, BackdropLayer, Block, Fit, Haptic, Media};

listed! { 24: Hero(Hero) = "hero" }

words!(HeroLayout { Start, Center });

kind! {
    /// A page's opening: a title, a line, a picture and its actions, the first of them primary; with `layout` "center" it fills the first screen with its content centred, `logo` an image URL drawn above the title and `wordmark` an image URL (a one-colour SVG) drawn as the title in the text colour, the title text kept for screen readers; `backdrop` puts images behind it that face the pointer, drift on scroll and may land on another block.
    pub struct Hero {
        id: Option<String>,
        title: String,
        subtitle: Option<String>,
        media: Option<Media>,
        actions: Option<Vec<Act>>,
        layout: Option<HeroLayout>,
        logo: Option<String>,
        wordmark: Option<String>,
        backdrop: Option<BackdropLayer>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let media = Media::new("/media/chart.png", "a bar chart", 640_u32, 360_u32).caption("This week");
    let act = Act {
        label: "Start".into(),
        action: Some("start".into()),
        haptic: Some(Haptic::Light),
        ..Act::default()
    };
    let hero = Hero::new("Blocks")
        .id("hero")
        .subtitle("One shape, three renderers")
        .media(media)
        .actions(vec![act]);
    let open = |label: &str, action: &str| Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    };
    let flock = Hero::new("Cooee")
        .id("flock")
        .layout(HeroLayout::Center)
        .logo("/media/flock.svg")
        .wordmark("/media/cooee-wordmark.svg")
        .subtitle("Talk to your crew, right where the work happens.")
        .actions(vec![open("Get Cooee", "get"), open("How it works", "how")]);
    let mut resting = super::section::flock(6);
    resting.items.iter_mut().for_each(|i| i.land = None);
    let birds = Hero::new("Blocks")
        .id("backdrop")
        .layout(HeroLayout::Center)
        .subtitle("One shape, three renderers")
        .actions(vec![open("Start", "start")])
        .backdrop(resting);
    vec![
        Block::Hero(Box::new(hero)),
        Block::Hero(Box::new(flock)),
        Block::Hero(Box::new(birds)),
    ]
}

impl Fit for Hero {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|h| h.backdrop.as_ref()?.unfit());
}
