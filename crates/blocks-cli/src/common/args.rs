pub(crate) type Args<'a> = std::iter::Peekable<std::slice::Iter<'a, String>>;

pub(crate) fn value(it: &mut Args<'_>, flag: &str) -> Result<String, String> {
    it.next().cloned().ok_or_else(|| format!("{flag} needs a value"))
}

pub(crate) fn number(it: &mut Args<'_>, flag: &str) -> Result<u64, String> {
    let v = value(it, flag)?;
    v.parse().map_err(|_| format!("{flag} {v}: not a whole number"))
}

pub(crate) fn unknown(flag: &str) -> String {
    format!("{flag}: unknown flag")
}

pub(crate) fn names(it: &mut Args<'_>, flag: &str, into: &mut Vec<String>) -> Result<(), String> {
    if it.peek().is_some_and(|next| !next.starts_with('-')) {
        into.push(value(it, flag)?);
    }
    Ok(())
}
