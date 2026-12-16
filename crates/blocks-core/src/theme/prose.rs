use serde::{Deserialize, Serialize};

#[doc(hidden)]
pub const PROSE_SIZE_MIN: f64 = 0.75;
#[doc(hidden)]
pub const PROSE_SIZE_MAX: f64 = 2.0;
#[doc(hidden)]
pub const PROSE_LEADING_MIN: f64 = 1.15;
#[doc(hidden)]
pub const PROSE_LEADING_MAX: f64 = 2.2;
#[doc(hidden)]
pub const PROSE_FLOW_MIN: f64 = 0.25;
#[doc(hidden)]
pub const PROSE_FLOW_MAX: f64 = 2.0;
#[doc(hidden)]
pub const PROSE_FLOW_SCALE_MIN: f64 = 0.25;
#[doc(hidden)]
pub const PROSE_FLOW_SCALE_MAX: f64 = 1.5;

#[doc(hidden)]
pub const PROSE_HEADING_K_BASE: f64 = 0.45;
#[doc(hidden)]
pub const PROSE_HEADING_K_SLOPE: f64 = 0.55;
#[doc(hidden)]
pub const PROSE_HEADING_SCALES: [f64; 4] = [0.68, 0.42, 0.22, 0.08];
#[doc(hidden)]
pub const PROSE_HEADING_LEAD_HIGH: f64 = 0.35;
#[doc(hidden)]
pub const PROSE_HEADING_LEAD_LOW: f64 = 0.55;
#[cfg(feature = "schema")]
#[doc(hidden)]
pub const PROSE_HEADING_TRACK_HIGH: f64 = -0.02;
#[cfg(feature = "schema")]
#[doc(hidden)]
pub const PROSE_HEADING_TRACK_MID: f64 = -0.01;

#[doc(hidden)]
pub const PROSE_GAP_BODY: f64 = 0.65;
#[doc(hidden)]
pub const PROSE_GAP_H1: f64 = 1.35;
#[doc(hidden)]
pub const PROSE_GAP_H2: f64 = 1.15;
#[doc(hidden)]
pub const PROSE_GAP_H3: f64 = 0.90;
#[doc(hidden)]
pub const PROSE_GAP_AFTER_HEADING: f64 = 0.38;
#[doc(hidden)]
pub const PROSE_GAP_BLOCK: f64 = 0.85;
#[doc(hidden)]
pub const PROSE_GAP_RULE: f64 = 1.00;
#[doc(hidden)]
pub const PROSE_GAP_LIST: f64 = 0.22;

#[doc(hidden)]
pub const PROSE_INDENT_BASE: f64 = 1.15;
#[doc(hidden)]
pub const PROSE_INDENT_SLOPE: f64 = 0.35;
#[doc(hidden)]
pub const PROSE_QUOTE_INDENT: f64 = 0.85;
#[doc(hidden)]
pub const PROSE_QUOTE_PAD_BLOCK: f64 = 0.15;
#[doc(hidden)]
pub const PROSE_CODE_SIZE: f64 = 0.88;
#[doc(hidden)]
pub const PROSE_CODE_PAD_BLOCK: f64 = 0.45;
#[doc(hidden)]
pub const PROSE_CODE_PAD_INLINE: f64 = 0.65;
#[doc(hidden)]
pub const PROSE_TABLE_SIZE: f64 = 0.92;
#[doc(hidden)]
pub const PROSE_TABLE_PAD_BLOCK: f64 = 0.22;
#[doc(hidden)]
pub const PROSE_TABLE_PAD_INLINE: f64 = 0.45;
#[doc(hidden)]
pub const PROSE_MEASURE_EM: f64 = 42.0;

/// Streaming caret width in em.
pub const PROSE_CARET_WIDTH: f64 = 0.45;
/// Streaming caret height in em.
pub const PROSE_CARET_HEIGHT: f64 = 0.92;
/// Streaming caret inline-start gap in em.
pub const PROSE_CARET_GAP: f64 = 0.18;
#[cfg(feature = "schema")]
#[doc(hidden)]
pub const PROSE_CARET_DROP: f64 = -0.08;

macro_rules! bounded {
    ($(#[$m:meta])* pub $name:ident($min:expr, $max:expr, $label:expr)) => {
        $(#[$m])*
        #[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        #[serde(try_from = "f64", into = "f64")]
        #[cfg_attr(feature = "schema", schemars(inline))]
        pub struct $name(f64);

        impl TryFrom<f64> for $name {
            type Error = String;

            fn try_from(x: f64) -> Result<Self, String> {
                if x.is_finite() && ($min..=$max).contains(&x) {
                    Ok(Self(x))
                } else {
                    Err(format!("{x}: {} must be between {} and {}", $label, $min, $max))
                }
            }
        }

        impl From<$name> for f64 {
            fn from(v: $name) -> Self {
                v.0
            }
        }
    };
}

bounded!(
    /// Validated prose body size multiplier in `0.75..=2.0`.
    pub ProseSize(PROSE_SIZE_MIN, PROSE_SIZE_MAX, "prose size")
);
bounded!(
    /// Validated prose leading multiplier in `1.15..=2.2`.
    pub ProseLeading(PROSE_LEADING_MIN, PROSE_LEADING_MAX, "prose leading")
);
bounded!(
    /// Validated prose flow factor in `0.25..=2.0`.
    pub ProseFlow(PROSE_FLOW_MIN, PROSE_FLOW_MAX, "prose flow")
);

/// Three-knob prose rhythm triple (`size`, `leading`, `flow`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(deny_unknown_fields)]
pub struct ProseTriple {
    pub size: ProseSize,
    pub leading: ProseLeading,
    pub flow: ProseFlow,
}

impl ProseTriple {
    /// Canonical compact preset (`0.95 / 1.40 / 0.50`) for chat bubbles, inspectors, and tool bodies.
    pub const COMPACT: Self = Self {
        size: ProseSize(0.95),
        leading: ProseLeading(1.40),
        flow: ProseFlow(0.50),
    };
    /// Canonical body preset (`1.00 / 1.55 / 0.75`) for cards, sections, and modals.
    pub const BODY: Self = Self {
        size: ProseSize(1.00),
        leading: ProseLeading(1.55),
        flow: ProseFlow(0.75),
    };
    /// Canonical doc preset (`1.125 / 1.65 / 1.00`) for standalone reading surfaces.
    pub const DOC: Self = Self {
        size: ProseSize(1.125),
        leading: ProseLeading(1.65),
        flow: ProseFlow(1.00),
    };

    /// Raw `(size, leading, flow)` numbers.
    #[must_use]
    pub const fn raw(self) -> (f64, f64, f64) {
        (self.size.0, self.leading.0, self.flow.0)
    }
}

/// Optional theme overrides for the three prose presets in `style.json`.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(deny_unknown_fields)]
pub struct ProseTheme {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub compact: Option<ProseTriple>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub body: Option<ProseTriple>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub doc: Option<ProseTriple>,
}

impl ProseTheme {
    /// Resolves the triple for `role`, falling back to canonical defaults.
    #[must_use]
    pub const fn triple(&self, role: ProseRole) -> ProseTriple {
        match role {
            ProseRole::Compact => match self.compact {
                Some(t) => t,
                None => ProseTriple::COMPACT,
            },
            ProseRole::Body => match self.body {
                Some(t) => t,
                None => ProseTriple::BODY,
            },
            ProseRole::Doc => match self.doc {
                Some(t) => t,
                None => ProseTriple::DOC,
            },
        }
    }
}

/// Container prose preset role.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum ProseRole {
    Compact,
    #[default]
    Body,
    Doc,
}

impl ProseRole {
    /// Wire preset name (`"compact"`, `"body"`, or `"doc"`).
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Compact => "compact",
            Self::Body => "body",
            Self::Doc => "doc",
        }
    }

    /// Canonical default triple for this role.
    #[must_use]
    pub const fn default_triple(self) -> ProseTriple {
        match self {
            Self::Compact => ProseTriple::COMPACT,
            Self::Body => ProseTriple::BODY,
            Self::Doc => ProseTriple::DOC,
        }
    }
}

/// Prose part classification for top-only vertical gap derivation.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProsePartKind {
    Heading(u8),
    Para,
    Quote,
    List,
    NestedList,
    Code,
    Table,
    Rule,
}

/// Resolved typography metrics derived from base font size and `(size, leading, flow)`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ProseMetrics {
    pub size: f64,
    pub leading: f64,
    pub flow: f64,
    pub body_size: f64,
    pub line_height: f64,
    pub flow_unit: f64,
    pub heading_k: f64,
    pub indent: f64,
    pub list_item_gap: f64,
    pub quote_pad_start: f64,
    pub quote_pad_block: f64,
    pub code_size: f64,
    pub code_line_height: f64,
    pub code_pad_block: f64,
    pub code_pad_inline: f64,
    pub table_size: f64,
    pub table_pad_block: f64,
    pub table_pad_inline: f64,
    pub measure: Option<f64>,
}

#[must_use]
pub(crate) fn clamp_prose(value: f64, min: f64, max: f64, fallback: f64) -> f64 {
    if value.is_finite() {
        value.clamp(min, max)
    } else {
        fallback
    }
}

impl ProseMetrics {
    /// Resolves prose metrics from base size, context/explicit preset, optional knob overrides, theme overrides, and spacing tokens.
    #[must_use]
    pub fn resolve(
        base: f64,
        context: ProseRole,
        explicit_preset: Option<ProseRole>,
        knobs: (Option<f64>, Option<f64>, Option<f64>),
        theme: Option<&ProseTheme>,
        tokens: (f64, f64),
    ) -> Self {
        let role = explicit_preset.unwrap_or(context);
        let base_triple = theme.map_or_else(|| role.default_triple(), |t| t.triple(role));
        let (def_size, def_leading, def_flow) = base_triple.raw();
        let size = knobs
            .0
            .map_or(def_size, |v| clamp_prose(v, PROSE_SIZE_MIN, PROSE_SIZE_MAX, def_size));
        let leading = knobs.1.map_or(def_leading, |v| {
            clamp_prose(v, PROSE_LEADING_MIN, PROSE_LEADING_MAX, def_leading)
        });
        let flow = knobs
            .2
            .map_or(def_flow, |v| clamp_prose(v, PROSE_FLOW_MIN, PROSE_FLOW_MAX, def_flow));
        let (s1, s2) = tokens;
        let body_size = base * size;
        let line_height = body_size * leading;
        let flow_unit = line_height * flow;
        let flow_clamped = flow.clamp(PROSE_FLOW_SCALE_MIN, PROSE_FLOW_SCALE_MAX);
        let heading_k = PROSE_HEADING_K_BASE + PROSE_HEADING_K_SLOPE * flow_clamped;
        let indent = body_size * (PROSE_INDENT_BASE + PROSE_INDENT_SLOPE * flow_clamped);
        Self {
            size,
            leading,
            flow,
            body_size,
            line_height,
            flow_unit,
            heading_k,
            indent,
            list_item_gap: PROSE_GAP_LIST * flow_unit,
            quote_pad_start: PROSE_QUOTE_INDENT * indent,
            quote_pad_block: PROSE_QUOTE_PAD_BLOCK * flow_unit,
            code_size: PROSE_CODE_SIZE * body_size,
            code_line_height: PROSE_CODE_SIZE * line_height,
            code_pad_block: s2.max(PROSE_CODE_PAD_BLOCK * flow_unit),
            code_pad_inline: s2.max(PROSE_CODE_PAD_INLINE * indent),
            table_size: PROSE_TABLE_SIZE * body_size,
            table_pad_block: s1.max(PROSE_TABLE_PAD_BLOCK * flow_unit),
            table_pad_inline: s2.max(PROSE_TABLE_PAD_INLINE * indent),
            measure: (role == ProseRole::Doc).then_some(PROSE_MEASURE_EM * body_size),
        }
    }

    /// Heading font size for `level` (1..=6; 4..=6 clamp to h4).
    #[must_use]
    pub fn heading_size(&self, level: u8) -> f64 {
        let [h1, h2, h3, h4] = PROSE_HEADING_SCALES;
        let scale = match level {
            1 => h1,
            2 => h2,
            3 => h3,
            _ => h4,
        };
        self.body_size * (1.0 + scale * self.heading_k)
    }

    /// Heading line height in pixels for `level`.
    #[must_use]
    pub fn heading_line_height(&self, level: u8) -> f64 {
        let ratio = if level <= 2 {
            1.0 + (self.leading - 1.0) * PROSE_HEADING_LEAD_HIGH
        } else {
            1.0 + (self.leading - 1.0) * PROSE_HEADING_LEAD_LOW
        };
        self.heading_size(level) * ratio
    }

    /// Top-only vertical gap before `curr` when preceded by `prev` (`None` for the first part).
    #[must_use]
    pub fn gap_before(&self, prev: Option<ProsePartKind>, curr: ProsePartKind) -> f64 {
        let Some(prev) = prev else {
            return 0.0;
        };
        let factor = match (prev, curr) {
            (ProsePartKind::List | ProsePartKind::NestedList, ProsePartKind::NestedList)
            | (ProsePartKind::NestedList, ProsePartKind::List) => PROSE_GAP_LIST,
            (ProsePartKind::Heading(_), _) => PROSE_GAP_AFTER_HEADING,
            (_, ProsePartKind::Heading(1)) => PROSE_GAP_H1,
            (_, ProsePartKind::Heading(2)) => PROSE_GAP_H2,
            (_, ProsePartKind::Heading(_)) => PROSE_GAP_H3,
            (ProsePartKind::Rule, _) | (_, ProsePartKind::Rule) => PROSE_GAP_RULE,
            (ProsePartKind::Code | ProsePartKind::Table, _) | (_, ProsePartKind::Code | ProsePartKind::Table) => {
                PROSE_GAP_BLOCK
            }
            _ => PROSE_GAP_BODY,
        };
        factor * self.flow_unit
    }
}
