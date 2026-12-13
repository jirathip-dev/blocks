use crate::kind::{Block, Image, ImageSize, Label, Tone};

listed! { 15: Images(Images) = "images" }

kind! {
    /// A strip of images.
    pub struct Images {
        id: Option<String>,
        size: Option<ImageSize>,
        items: Vec<Image>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let image = Image {
        src: "/media/a.png".into(),
        alt: Some("a".into()),
        caption: Some("before".into()),
        badge: Some(Label {
            text: "✎ 4".into(),
            tone: Some(Tone::Warn),
            ..Label::default()
        }),
    };
    vec![Block::Images(Box::new(Images::new(vec![image]).id("shots")))]
}
