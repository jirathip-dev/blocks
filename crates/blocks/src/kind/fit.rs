use crate::kind::{Fallback, Fields};

pub(crate) trait Fit: Sized {
    const UNFIT: Option<fn(&Self) -> Option<String>> = None;
    const FALLBACK: Option<fn(&Self) -> Fallback> = None;
}

pub(crate) trait Held {
    fn id(&self) -> Option<&str>;
    fn more(&self) -> &Fields;
}
