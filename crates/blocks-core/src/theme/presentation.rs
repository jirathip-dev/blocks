pick! { pub RowLayout { Standard, Compact, Byline } }
pick! { pub SelectionStyle { Neutral, Tinted, Edge } }
pick! { pub InputStyle { Outlined, Filled, Minimal } }
pick! { pub DialogStyle { Bordered, Flat, Raised } }

/// Optional host presentation where each unset variant keeps the renderer's own default.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Presentation {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rows: Option<RowLayout>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub selection: Option<SelectionStyle>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inputs: Option<InputStyle>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dialogs: Option<DialogStyle>,
}
