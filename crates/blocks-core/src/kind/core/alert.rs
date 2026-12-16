use serde::{Deserialize, Serialize};

use crate::kind::{Act, Block, Fallback, Fit, Screen};

listed! { 48: Alert(Alert) = "alert" }

words!(AlertTone { Info, Ok, Warn, Bad });

/// Whether an alert can be dismissed: `true` hides it on the client, `false` keeps it, an action's name hides it and sends that action with the alert's id.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(untagged)]
pub enum AlertDismiss {
    Flag(bool),
    Action(String),
}

impl From<bool> for AlertDismiss {
    fn from(b: bool) -> Self {
        Self::Flag(b)
    }
}

impl From<&str> for AlertDismiss {
    fn from(s: &str) -> Self {
        Self::Action(s.into())
    }
}

kind! {
    /// A persistent inline callout in a tone (`info` by default, `ok`, `warn`, `bad`): a badge with the tone's mark (or `icon`, a short mark), the `title`, an optional markdown `body`, a × for `dismiss` and up to three `actions`, the first drawn primary; a `bad` alert is announced at once.
    pub struct Alert {
        id: Option<String>,
        tone: Option<AlertTone>,
        title: String,
        body: Option<String>,
        icon: Option<String>,
        dismiss: Option<AlertDismiss>,
        actions: Option<Vec<Act>>,
    }
}

impl AlertTone {
    /// The mark the tone draws in the badge of an alert with no `icon`.
    #[must_use]
    pub fn mark(&self) -> &'static str {
        match self {
            Self::Ok => "✓",
            Self::Warn => "!",
            Self::Bad => "×",
            _ => "i",
        }
    }
}

impl AlertDismiss {
    /// The action a tap on × sends, when it sends one.
    #[must_use]
    pub fn action(&self) -> Option<&str> {
        match self {
            Self::Action(a) => Some(a),
            Self::Flag(_) => None,
        }
    }

    /// Whether the alert draws a × at all.
    #[must_use]
    pub fn shown(&self) -> bool {
        matches!(self, Self::Flag(true) | Self::Action(_))
    }
}

impl Alert {
    fn unfit(&self) -> Option<String> {
        if self.title.trim().is_empty() {
            return Some("an alert with a blank title".into());
        }
        if self.dismiss.as_ref().and_then(AlertDismiss::action).is_some_and(|a| a.trim().is_empty()) {
            return Some("dismiss names an empty action".into());
        }
        let n = self.actions.as_ref().map_or(0, Vec::len);
        (n > 3).then(|| format!("{n} actions: an alert has at most 3"))
    }

    fn plain(&self) -> Fallback {
        Fallback {
            title: self.title.clone(),
            subtitle: self.body.clone().filter(|b| !b.is_empty()),
            tap: None,
        }
    }
}

impl Fit for Alert {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(Self::unfit);
    const FALLBACK: Option<fn(&Self) -> Fallback> = Some(Self::plain);
}

impl Screen {
    /// A screen whose loading failed: `alert`, a `bad` alert with its retry, as its only block.
    #[must_use]
    pub fn error(title: &str, alert: Alert) -> Self {
        let alert = Alert {
            tone: Some(AlertTone::Bad),
            ..alert
        };
        Screen::new().title(title).blocks(vec![Block::Alert(Box::new(alert))])
    }
}

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

pub(super) fn sample() -> Vec<Block> {
    let failed = Alert::new("Dispatch failed")
        .id("failed")
        .tone(AlertTone::Bad)
        .body("Runner **mini-2** stopped answering at `14:32`. The queued jobs are safe.")
        .dismiss(true)
        .actions(vec![act("Retry dispatch", "retry"), act("Daemon logs", "logs")]);
    let stale = Alert::new("Runner mini-2 offline · showing a snapshot from 3m ago")
        .id("stale")
        .tone(AlertTone::Warn)
        .dismiss("hide-stale")
        .actions(vec![act("Reconnect", "reconnect")]);
    vec![Block::Alert(Box::new(failed)), Block::Alert(Box::new(stale))]
}
