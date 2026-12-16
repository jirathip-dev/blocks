use serde::Serialize;

/// What makes a screen unfit to send: a server checks its own before it serves it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(tag = "fault", rename_all = "kebab-case")]
pub enum Fault {
    Twice {
        id: String,
        at: [String; 2],
    },
    ActTwice {
        block: String,
        action: String,
        at: [String; 2],
    },
    Unnamed {
        kind: String,
    },
    Unknown {
        kind: String,
    },
    Shape {
        kind: String,
        why: String,
    },
    Extra {
        kind: String,
        field: String,
    },
    Clash {
        kind: String,
    },
    Bare {
        kind: String,
        id: String,
    },
    State {
        key: String,
    },
    Link {
        at: String,
        url: String,
    },
    Aim {
        field: String,
        id: String,
    },
    Land {
        item: String,
        on: String,
    },
}
