use serde::{Deserialize, Serialize};

wire! {
    /// Decorative images behind a section or hero: each at a depth, facing the pointer, drifting on scroll, some landing on a block.
    pub struct BackdropLayer {
        label: String,
        items: Vec<BackdropItem>,
    }
}

wire! {
    /// One image in a backdrop: its frames, where it rests wide and compact, how near it is (0 to 100), and where it lands.
    pub struct BackdropItem {
        image: BackdropFrames,
        at: BackdropSpot,
        compact: Option<BackdropSpot>,
        depth: u8,
        land: Option<BackdropLand>,
    }
}

wire! {
    /// A point in the holder's box, in percent of its width and height: the item's centre.
    pub struct BackdropSpot {
        x: u8,
        y: u8,
    }
}

wire! {
    /// A block to land on, and how far along its top edge, in percent of its width.
    pub struct BackdropLand {
        on: String,
        x: u8,
    }
}

wire! {
    /// The images an item shows: at rest, toward each direction, and blinking. The app makes them.
    pub struct BackdropFrames {
        rest: String,
        faces: Option<Facing>,
        looks: Option<Vec<BackdropLook>>,
        blink: Option<String>,
    }
}

wire! {
    /// The frame an item shows when the pointer is that way.
    pub struct BackdropLook {
        toward: Toward,
        src: String,
    }
}

words!(Facing { Left, Right });
words!(Toward {
    Front,
    Left,
    Right,
    Up,
    Down,
    UpLeft,
    UpRight,
    DownLeft,
    DownRight
});

const MOST: usize = 32;

impl BackdropLayer {
    /// A backdrop named `label` for readers, holding `items`.
    pub fn new(label: impl Into<String>, items: Vec<BackdropItem>) -> Self {
        Self {
            label: label.into(),
            items,
        }
    }

    pub(crate) fn unfit(&self) -> Option<String> {
        if self.label.is_empty() {
            return Some("backdrop.label is empty".into());
        }
        if self.items.len() > MOST {
            return Some(format!("backdrop holds {} items, at most {MOST}", self.items.len()));
        }
        self.items
            .iter()
            .enumerate()
            .find_map(|(i, item)| item.unfit().map(|why| format!("backdrop.items[{i}].{why}")))
    }
}

impl BackdropItem {
    /// An item showing `image`, resting at `at` wide, at `depth` (0 far to 100 near).
    pub fn new(image: BackdropFrames, at: BackdropSpot, depth: u8) -> Self {
        Self {
            image,
            at,
            depth,
            ..Self::default()
        }
    }

    /// Where it rests at compact widths; with none it is not drawn there.
    #[must_use]
    pub fn compact(mut self, at: BackdropSpot) -> Self {
        self.compact = Some(at);
        self
    }

    /// The block it lands on as the page scrolls.
    #[must_use]
    pub fn land(mut self, land: BackdropLand) -> Self {
        self.land = Some(land);
        self
    }

    fn unfit(&self) -> Option<String> {
        let spots = [("at", Some(&self.at)), ("compact", self.compact.as_ref())];
        let spots = spots.into_iter().filter_map(|(k, s)| Some((k, s?)));
        let over = spots.flat_map(|(k, s)| [(format!("{k}.x"), s.x), (format!("{k}.y"), s.y)]);
        let over = over
            .chain([("depth".to_string(), self.depth)])
            .chain(self.land.as_ref().map(|l| ("land.x".to_string(), l.x)))
            .find(|(_, v)| *v > 100);
        if let Some((k, v)) = over {
            return Some(format!("{k} is {v}, over 100"));
        }
        if self.land.as_ref().is_some_and(|l| l.on.is_empty()) {
            return Some("land.on is empty".into());
        }
        self.image.unfit().map(|why| format!("image.{why}"))
    }
}

impl BackdropFrames {
    /// The frames of an image whose resting frame is `rest`.
    pub fn new(rest: impl Into<String>) -> Self {
        Self {
            rest: rest.into(),
            ..Self::default()
        }
    }

    /// Which way the resting frame faces, so it mirrors toward the other side.
    #[must_use]
    pub fn faces(mut self, faces: Facing) -> Self {
        self.faces = Some(faces);
        self
    }

    /// A frame for each direction the pointer can be.
    #[must_use]
    pub fn looks(mut self, looks: Vec<BackdropLook>) -> Self {
        self.looks = Some(looks);
        self
    }

    /// The frame shown for a blink.
    #[must_use]
    pub fn blink(mut self, src: impl Into<String>) -> Self {
        self.blink = Some(src.into());
        self
    }

    fn unfit(&self) -> Option<String> {
        if self.rest.is_empty() || self.blink.as_ref().is_some_and(String::is_empty) {
            return Some("a frame with no src".into());
        }
        let looks = self.looks.as_deref().unwrap_or_default();
        if looks.iter().any(|l| l.src.is_empty()) {
            return Some("a look with no src".into());
        }
        let twice = looks
            .iter()
            .enumerate()
            .find(|(i, l)| looks.iter().skip(i + 1).any(|m| m.toward == l.toward));
        twice.map(|(_, l)| format!("looks has two frames toward {:?}", l.toward))
    }
}

impl BackdropSpot {
    /// The point `x` % across and `y` % down the holder's box.
    pub fn new(x: u8, y: u8) -> Self {
        Self { x, y }
    }
}

impl BackdropLand {
    /// Land on block `on`, `x` % along its top edge.
    pub fn new(on: impl Into<String>, x: u8) -> Self {
        Self { on: on.into(), x }
    }
}

impl BackdropLook {
    /// The frame `src`, shown when the pointer is `toward`.
    pub fn new(toward: Toward, src: impl Into<String>) -> Self {
        Self {
            toward,
            src: src.into(),
        }
    }
}
