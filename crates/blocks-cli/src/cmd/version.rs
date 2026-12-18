use crate::common::out;

pub(super) fn usage() -> String {
    "blocks version".into()
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    if !args.is_empty() {
        return Err(format!("usage: {}", usage()));
    }
    out::write(None, concat!("blocks ", env!("CARGO_PKG_VERSION"), "\n")).map(|()| true)
}
