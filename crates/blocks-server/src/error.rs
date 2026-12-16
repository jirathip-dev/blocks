use std::fmt;

use blocks_core::{Toast, Tone};

/// Failure when building a screen; maps to `KeyState.gone`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ScreenError {
    Unauthorized,
    Forbidden,
    NotFound,
    Internal(String),
}

impl ScreenError {
    /// HTTP status code carried in `KeyState.gone`.
    pub fn status(&self) -> u16 {
        match self {
            Self::Unauthorized => 401,
            Self::Forbidden => 403,
            Self::NotFound => 404,
            Self::Internal(_) => 500,
        }
    }
}

impl fmt::Display for ScreenError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Unauthorized => f.write_str("unauthorized"),
            Self::Forbidden => f.write_str("forbidden"),
            Self::NotFound => f.write_str("not found"),
            Self::Internal(msg) => f.write_str(msg),
        }
    }
}

impl std::error::Error for ScreenError {}

/// Failure when handling an action; maps to HTTP status and JSON `Answer { toast }`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ActionError {
    BadRequest(String),
    Unauthorized(String),
    Forbidden(String),
    NotFound(String),
    Conflict(String),
    Refused(Box<Toast>),
    Internal(String),
}

impl ActionError {
    /// HTTP status code returned for this action error.
    pub fn status(&self) -> u16 {
        match self {
            Self::BadRequest(_) => 400,
            Self::Unauthorized(_) => 401,
            Self::Forbidden(_) => 403,
            Self::NotFound(_) => 404,
            Self::Conflict(_) => 409,
            Self::Refused(_) => 422,
            Self::Internal(_) => 500,
        }
    }

    /// Converts this action error into the user-facing toast returned in `Answer`.
    pub fn into_toast(self) -> Toast {
        match self {
            Self::Refused(toast) => *toast,
            Self::BadRequest(msg)
            | Self::Unauthorized(msg)
            | Self::Forbidden(msg)
            | Self::NotFound(msg)
            | Self::Conflict(msg)
            | Self::Internal(msg) => Toast::new(msg).tone(Tone::Bad),
        }
    }
}

impl fmt::Display for ActionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Refused(toast) => f.write_str(&toast.title),
            Self::BadRequest(msg)
            | Self::Unauthorized(msg)
            | Self::Forbidden(msg)
            | Self::NotFound(msg)
            | Self::Conflict(msg)
            | Self::Internal(msg) => f.write_str(msg),
        }
    }
}

impl std::error::Error for ActionError {}
