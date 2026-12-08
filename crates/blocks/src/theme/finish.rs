use super::Style;

pick!(
    /// The case a label is set in.
    pub LabelCase { AsIs, Lower, Upper }
);

impl LabelCase {
    /// The `text-transform` this case draws with.
    #[must_use]
    pub const fn css(self) -> &'static str {
        match self {
            Self::AsIs => "none",
            Self::Lower => "lowercase",
            Self::Upper => "uppercase",
        }
    }
}

pick!(
    /// A label a style may decorate.
    pub LabelRole { Kind, Header, Group, Section, Title, Button, Chip, Back, Said, Picked, Screen }
);

/// A named way the look draws a part.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Finish {
    Surface,
    Tint,
    Button,
    Mark,
    Gauge,
    Label(LabelRole),
}

impl Finish {
    /// Every finish: the five parts, then a label for each `LabelRole`.
    pub const ALL: [Self; 16] = [
        Self::Surface,
        Self::Tint,
        Self::Button,
        Self::Mark,
        Self::Gauge,
        Self::Label(LabelRole::Kind),
        Self::Label(LabelRole::Header),
        Self::Label(LabelRole::Group),
        Self::Label(LabelRole::Section),
        Self::Label(LabelRole::Title),
        Self::Label(LabelRole::Button),
        Self::Label(LabelRole::Chip),
        Self::Label(LabelRole::Back),
        Self::Label(LabelRole::Said),
        Self::Label(LabelRole::Picked),
        Self::Label(LabelRole::Screen),
    ];

    /// The finish's name: `surface`, `tint`, `button`, `mark`, `gauge` or `<role>-label`.
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Surface => "surface",
            Self::Tint => "tint",
            Self::Button => "button",
            Self::Mark => "mark",
            Self::Gauge => "gauge",
            Self::Label(LabelRole::Kind) => "kind-label",
            Self::Label(LabelRole::Header) => "header-label",
            Self::Label(LabelRole::Group) => "group-label",
            Self::Label(LabelRole::Section) => "section-label",
            Self::Label(LabelRole::Title) => "title-label",
            Self::Label(LabelRole::Button) => "button-label",
            Self::Label(LabelRole::Chip) => "chip-label",
            Self::Label(LabelRole::Back) => "back-label",
            Self::Label(LabelRole::Said) => "said-label",
            Self::Label(LabelRole::Picked) => "picked-label",
            Self::Label(LabelRole::Screen) => "screen-label",
        }
    }

    /// The selector the web draws this finish on: its `as-<name>` class, or the `button` elements; `None` for a finish no part wears yet.
    #[must_use]
    pub const fn selector(self) -> Option<&'static str> {
        match self {
            Self::Surface => Some(".as-surface"),
            Self::Tint => Some(".as-tint"),
            Self::Button => Some("button,a.btn"),
            Self::Mark => Some(".as-mark"),
            Self::Gauge => Some(".as-gauge"),
            Self::Label(LabelRole::Header) => Some(".as-header-label"),
            Self::Label(LabelRole::Section) => Some(".as-section-label"),
            Self::Label(LabelRole::Title) => Some(".as-title-label"),
            Self::Label(LabelRole::Button) => Some(".as-button-label"),
            Self::Label(LabelRole::Chip) => Some(".as-chip-label"),
            Self::Label(LabelRole::Picked) => Some(".as-picked-label"),
            Self::Label(LabelRole::Screen) => Some(".as-screen-label"),
            Self::Label(LabelRole::Kind | LabelRole::Group | LabelRole::Back | LabelRole::Said) => None,
        }
    }

    /// The finish named `name`, as an `as-<name>` class names it.
    #[must_use]
    pub fn named(name: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|f| f.name() == name)
    }
}

/// The one variant a finish has today.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Variant {
    Primary,
}

impl Variant {
    /// Every variant, as the Swift `Finish.Variant` lists them.
    pub const ALL: [Self; 1] = [Self::Primary];

    /// The variant's name: `primary`.
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Primary => "primary",
        }
    }
}

/// Where on the part a row lands.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum At {
    Part,
    Before,
    After,
    Variant(Variant),
}

impl At {
    const fn suffix(self) -> &'static str {
        match self {
            Self::Part => "",
            Self::Before => "::before",
            Self::After => "::after",
            Self::Variant(Variant::Primary) => ".primary",
        }
    }
}

/// What a row lands on: the parts that wear a finish, the whole page, every block of the named kinds, or the selectors its own sheet names.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum On {
    Finish(Finish),
    Page,
    Kinds(&'static [&'static str]),
    Sheet,
}

impl On {
    /// The finish this row restyles; `None` on the page or on kinds.
    #[must_use]
    pub const fn finish(self) -> Option<Finish> {
        match self {
            Self::Finish(f) => Some(f),
            Self::Page | Self::Kinds(_) | Self::Sheet => None,
        }
    }

    fn selector(self) -> Option<String> {
        match self {
            Self::Finish(f) => f.selector().map(str::to_owned),
            Self::Page => Some(":root".to_owned()),
            Self::Kinds(kinds) => Some(kinds.iter().map(|k| format!(".b-{k}")).collect::<Vec<_>>().join(",")),
            Self::Sheet => None,
        }
    }
}

/// One row of a style value: declarations on a finish, the page or some kinds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Rule {
    pub on: On,
    pub at: At,
    pub put: &'static str,
}

impl Rule {
    /// A row on the part itself.
    #[must_use]
    pub const fn on(on: Finish, put: &'static str) -> Self {
        Self {
            on: On::Finish(on),
            at: At::Part,
            put,
        }
    }

    /// A row on the whole page.
    #[must_use]
    pub const fn page(put: &'static str) -> Self {
        Self {
            on: On::Page,
            at: At::Part,
            put,
        }
    }

    /// A row on every block of the named kinds.
    #[must_use]
    pub const fn kinds(kinds: &'static [&'static str], put: &'static str) -> Self {
        Self {
            on: On::Kinds(kinds),
            at: At::Part,
            put,
        }
    }

    /// A sheet of whole rules, selectors and media queries included, written as it stands.
    #[must_use]
    pub const fn sheet(put: &'static str) -> Self {
        Self {
            on: On::Sheet,
            at: At::Part,
            put,
        }
    }

    /// The same row at `at`.
    #[must_use]
    pub const fn at(self, at: At) -> Self {
        Self { at, ..self }
    }

    /// The CSS this row writes; empty on a finish no part wears.
    #[must_use]
    pub fn css(self) -> String {
        write(self.on, self.at, self.put)
    }
}

pub(super) fn write(on: On, at: At, put: &str) -> String {
    if on == On::Sheet {
        return put.to_owned();
    }
    let Some(selector) = on.selector() else {
        return String::new();
    };
    let mut out = String::new();
    let mut depth = 0u8;
    for c in selector.chars() {
        match c {
            '(' => depth = depth.saturating_add(1),
            ')' => depth = depth.saturating_sub(1),
            ',' if depth == 0 => out.push_str(at.suffix()),
            _ => {}
        }
        out.push(c);
    }
    format!("{out}{}{{{put}}}", at.suffix())
}

/// One axis, as `css` and the codegen read it.
pub struct Axis {
    pub name: &'static str,
    pub values: &'static [(&'static str, &'static [Rule])],
    pub of: fn(&Style) -> &'static [Rule],
}
