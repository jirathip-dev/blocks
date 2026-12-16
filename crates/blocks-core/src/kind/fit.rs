use crate::kind::{BuilderCtor, Fallback, Fields};

pub(crate) trait Fit: Sized {
    const UNFIT: Option<fn(&Self) -> Option<String>> = None;
    const FALLBACK: Option<fn(&Self) -> Fallback> = None;
}

pub(crate) trait Held {
    fn id(&self) -> Option<&str>;
    fn more(&self) -> &Fields;
}

pub(crate) trait BuilderSpec {
    const PARAMS: &'static [(&'static str, &'static str)];
    const SETTERS: &'static [(&'static str, &'static str)];
    const CTORS: &'static [BuilderCtor];
}
