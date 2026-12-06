use crate::kind::Fallback;

pub(crate) trait Fit: Sized {
    const UNFIT: Option<fn(&Self) -> Option<String>> = None;
    const FALLBACK: Option<fn(&Self) -> Fallback> = None;
}
