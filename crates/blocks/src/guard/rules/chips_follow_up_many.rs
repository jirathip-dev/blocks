use crate::guard::cx::{list, text, Cx};
use crate::guard::{Rule, Seen, Severity};

pub(super) const RULE: Rule = Rule {
    id: "chips/follow-up-many",
    severity: Severity::Warn,
    since: 19,
    what: "a `style: follow_up` choice with more than 5 prompts",
    fix: "Keep follow-ups to 3–5 short prompts; move a larger set to a `choice` with cards or a `picker` field.",
};

const MAX_PROMPTS: usize = 5;

pub(super) fn check(cx: &Cx, out: &mut Vec<Seen>) {
    for b in cx
        .blocks
        .iter()
        .filter(|b| b.kind == "choice" && text(b.o, "style") == Some("follow_up"))
    {
        let n = list(b.o, "options").count();
        if n > MAX_PROMPTS {
            out.push(RULE.saw(&b.at, format!("{n} prompts")));
        }
    }
}
