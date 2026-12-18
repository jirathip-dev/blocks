use serde::Serialize;

/// One stroke of a line icon on its 16 × 16 grid, drawn 1.5 wide in the text colour.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum IconMark {
    Line(&'static [[f32; 2]]),
    Shape(&'static [[f32; 2]]),
    Rect { x: f32, y: f32, w: f32, h: f32, r: f32 },
    Circle { x: f32, y: f32, r: f32 },
}

/// The side of the grid a line icon's marks are drawn on.
pub const ICON_GRID: f32 = 16.0;

/// The width of a line icon's strokes on its grid.
pub const ICON_STROKE: f32 = 1.5;

/// A built-in line icon: the name a screen writes, the SF Symbol the Swift views draw for it and its strokes.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Icon {
    pub name: &'static str,
    pub symbol: &'static str,
    pub marks: &'static [IconMark],
}

const fn rect(x: f32, y: f32, w: f32, h: f32, r: f32) -> IconMark {
    IconMark::Rect { x, y, w, h, r }
}

const fn circle(x: f32, y: f32, r: f32) -> IconMark {
    IconMark::Circle { x, y, r }
}

#[doc(hidden)]
pub const ICONS: &[Icon] = &[
    Icon {
        name: "arrow-down",
        symbol: "arrow.down",
        marks: &[
            IconMark::Line(&[[8.0, 2.25], [8.0, 13.5]]),
            IconMark::Line(&[[3.75, 9.25], [8.0, 13.5], [12.25, 9.25]]),
        ],
    },
    Icon {
        name: "chat",
        symbol: "bubble.left",
        marks: &[
            rect(2.25, 2.75, 11.5, 8.5, 3.0),
            IconMark::Line(&[[5.0, 11.25], [3.5, 13.75], [8.0, 11.25]]),
        ],
    },
    Icon {
        name: "chevron-down",
        symbol: "chevron.down",
        marks: &[IconMark::Line(&[[2.75, 5.75], [8.0, 11.0], [13.25, 5.75]])],
    },
    Icon {
        name: "chevron-left",
        symbol: "chevron.left",
        marks: &[IconMark::Line(&[[10.25, 2.75], [5.0, 8.0], [10.25, 13.25]])],
    },
    Icon {
        name: "folder",
        symbol: "folder",
        marks: &[IconMark::Shape(&[
            [2.25, 3.25],
            [6.25, 3.25],
            [7.75, 4.75],
            [13.75, 4.75],
            [13.75, 12.75],
            [2.25, 12.75],
        ])],
    },
    Icon {
        name: "gate",
        symbol: "checkmark.shield",
        marks: &[
            IconMark::Shape(&[
                [8.0, 1.75],
                [13.25, 3.75],
                [13.25, 8.0],
                [11.75, 11.25],
                [8.0, 14.25],
                [4.25, 11.25],
                [2.75, 8.0],
                [2.75, 3.75],
            ]),
            IconMark::Line(&[[5.5, 8.0], [7.25, 9.75], [10.5, 6.5]]),
        ],
    },
    Icon {
        name: "gauge",
        symbol: "gauge.with.dots.needle.33percent",
        marks: &[
            IconMark::Line(&[
                [2.25, 11.5],
                [2.69, 9.3],
                [3.93, 7.43],
                [5.8, 6.19],
                [8.0, 5.75],
                [10.2, 6.19],
                [12.07, 7.43],
                [13.31, 9.3],
                [13.75, 11.5],
            ]),
            IconMark::Line(&[[8.0, 11.5], [10.5, 8.5]]),
        ],
    },
    Icon {
        name: "gear",
        symbol: "gearshape",
        marks: &[
            circle(8.0, 8.0, 2.0),
            circle(8.0, 8.0, 4.5),
            IconMark::Line(&[[8.0, 1.75], [8.0, 3.25]]),
            IconMark::Line(&[[8.0, 12.75], [8.0, 14.25]]),
            IconMark::Line(&[[1.75, 8.0], [3.25, 8.0]]),
            IconMark::Line(&[[12.75, 8.0], [14.25, 8.0]]),
            IconMark::Line(&[[3.6, 3.6], [4.65, 4.65]]),
            IconMark::Line(&[[11.35, 11.35], [12.4, 12.4]]),
            IconMark::Line(&[[3.6, 12.4], [4.65, 11.35]]),
            IconMark::Line(&[[11.35, 4.65], [12.4, 3.6]]),
        ],
    },
    Icon {
        name: "globe",
        symbol: "globe",
        marks: &[
            circle(8.0, 8.0, 5.75),
            IconMark::Line(&[[2.25, 8.0], [13.75, 8.0]]),
            IconMark::Shape(&[
                [8.0, 2.25],
                [10.25, 5.0],
                [10.75, 8.0],
                [10.25, 11.0],
                [8.0, 13.75],
                [5.75, 11.0],
                [5.25, 8.0],
                [5.75, 5.0],
            ]),
        ],
    },
    Icon {
        name: "grid",
        symbol: "square.grid.2x2",
        marks: &[
            rect(2.25, 2.25, 4.75, 4.75, 1.25),
            rect(9.0, 2.25, 4.75, 4.75, 1.25),
            rect(2.25, 9.0, 4.75, 4.75, 1.25),
            rect(9.0, 9.0, 4.75, 4.75, 1.25),
        ],
    },
    Icon {
        name: "home",
        symbol: "house",
        marks: &[
            IconMark::Shape(&[[2.25, 7.0], [8.0, 2.25], [13.75, 7.0], [13.75, 13.75], [2.25, 13.75]]),
            IconMark::Line(&[[6.25, 13.75], [6.25, 10.0], [9.75, 10.0], [9.75, 13.75]]),
        ],
    },
    Icon {
        name: "inbox",
        symbol: "tray",
        marks: &[
            IconMark::Line(&[
                [2.25, 9.5],
                [5.25, 9.5],
                [6.25, 11.25],
                [9.75, 11.25],
                [10.75, 9.5],
                [13.75, 9.5],
            ]),
            IconMark::Shape(&[
                [3.5, 3.25],
                [12.5, 3.25],
                [13.75, 9.5],
                [13.75, 13.75],
                [2.25, 13.75],
                [2.25, 9.5],
            ]),
        ],
    },
    Icon {
        name: "list",
        symbol: "list.bullet",
        marks: &[
            IconMark::Line(&[[2.25, 4.0], [2.75, 4.0]]),
            IconMark::Line(&[[2.25, 8.0], [2.75, 8.0]]),
            IconMark::Line(&[[2.25, 12.0], [2.75, 12.0]]),
            IconMark::Line(&[[5.75, 4.0], [13.75, 4.0]]),
            IconMark::Line(&[[5.75, 8.0], [13.75, 8.0]]),
            IconMark::Line(&[[5.75, 12.0], [13.75, 12.0]]),
        ],
    },
    Icon {
        name: "mail",
        symbol: "envelope",
        marks: &[
            rect(2.25, 3.75, 11.5, 8.5, 1.25),
            IconMark::Line(&[[2.75, 4.5], [8.0, 8.75], [13.25, 4.5]]),
        ],
    },
    Icon {
        name: "mic",
        symbol: "mic",
        marks: &[
            rect(5.75, 1.75, 4.5, 7.75, 2.25),
            IconMark::Line(&[
                [3.5, 7.5],
                [3.75, 9.25],
                [5.0, 10.75],
                [8.0, 11.75],
                [11.0, 10.75],
                [12.25, 9.25],
                [12.5, 7.5],
            ]),
            IconMark::Line(&[[8.0, 11.75], [8.0, 14.25]]),
            IconMark::Line(&[[5.75, 14.25], [10.25, 14.25]]),
        ],
    },
    Icon {
        name: "phone",
        symbol: "phone",
        marks: &[IconMark::Shape(&[
            [3.25, 2.25],
            [5.75, 2.25],
            [6.75, 5.25],
            [5.25, 6.75],
            [9.25, 10.75],
            [10.75, 9.25],
            [13.75, 10.25],
            [13.75, 12.75],
            [12.75, 13.75],
            [10.5, 13.75],
            [6.5, 12.0],
            [4.0, 9.5],
            [2.25, 5.5],
            [2.25, 3.25],
        ])],
    },
    Icon {
        name: "plus",
        symbol: "plus.square",
        marks: &[
            rect(2.25, 2.25, 11.5, 11.5, 3.0),
            IconMark::Line(&[[5.5, 8.0], [10.5, 8.0]]),
            IconMark::Line(&[[8.0, 5.5], [8.0, 10.5]]),
        ],
    },
    Icon {
        name: "pulse",
        symbol: "waveform.path.ecg",
        marks: &[IconMark::Line(&[
            [2.25, 8.5],
            [5.0, 8.5],
            [6.5, 3.75],
            [9.5, 12.25],
            [11.0, 8.5],
            [13.75, 8.5],
        ])],
    },
    Icon {
        name: "search",
        symbol: "magnifyingglass",
        marks: &[
            circle(7.0, 7.0, 4.25),
            IconMark::Line(&[[10.25, 10.25], [13.75, 13.75]]),
        ],
    },
    Icon {
        name: "send",
        symbol: "arrow.up",
        marks: &[
            IconMark::Line(&[[8.0, 13.75], [8.0, 2.5]]),
            IconMark::Line(&[[3.75, 6.75], [8.0, 2.5], [12.25, 6.75]]),
        ],
    },
    Icon {
        name: "user",
        symbol: "person",
        marks: &[
            circle(8.0, 5.5, 2.75),
            IconMark::Line(&[
                [2.75, 13.75],
                [3.5, 11.25],
                [5.5, 9.75],
                [10.5, 9.75],
                [12.5, 11.25],
                [13.25, 13.75],
            ]),
        ],
    },
];

/// The built-in line icon named `name`, if the set has one.
pub fn icon(name: &str) -> Option<&'static Icon> {
    ICONS.iter().find(|i| i.name == name)
}

#[doc(hidden)]
pub fn names_icon(s: &str) -> bool {
    s.len() > 1
        && s.starts_with(|c: char| c.is_ascii_lowercase())
        && s.chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

impl Icon {
    #[doc(hidden)]
    pub fn svg(&self, cls: &str) -> String {
        let points = |p: &[[f32; 2]]| p.iter().map(|[x, y]| format!("{x},{y}")).collect::<Vec<_>>().join(" ");
        let marks: String = self
            .marks
            .iter()
            .map(|m| match m {
                IconMark::Line(p) => format!("<polyline points=\"{}\"></polyline>", points(p)),
                IconMark::Shape(p) => format!("<polygon points=\"{}\"></polygon>", points(p)),
                IconMark::Rect { x, y, w, h, r } => {
                    format!("<rect x=\"{x}\" y=\"{y}\" width=\"{w}\" height=\"{h}\" rx=\"{r}\"></rect>")
                }
                IconMark::Circle { x, y, r } => format!("<circle cx=\"{x}\" cy=\"{y}\" r=\"{r}\"></circle>"),
            })
            .collect();
        let cls = if cls.is_empty() {
            "b-ic".to_owned()
        } else {
            format!("{cls} b-ic")
        };
        format!("<svg class=\"{cls}\" viewBox=\"0 0 16 16\" aria-hidden=\"true\">{marks}</svg>")
    }
}
