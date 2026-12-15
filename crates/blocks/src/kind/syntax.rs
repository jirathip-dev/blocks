use serde::Serialize;

/// A run's colour role in drawn code, each worn as one theme token.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Syntax {
    Keyword,
    String,
    Comment,
    Number,
    Type,
}

impl Syntax {
    /// Every role, in the order the generated tables name them.
    pub const ALL: [Self; 5] = [Self::Keyword, Self::String, Self::Comment, Self::Number, Self::Type];

    /// The theme text token the role is drawn in, one the theme gate holds to 4.5:1 on `--bg` and `--card`.
    #[must_use]
    pub const fn shade(self) -> &'static str {
        match self {
            Self::Keyword => "--fk-p",
            Self::String => "--fk-g",
            Self::Comment => "--mute",
            Self::Number => "--fk-a",
            Self::Type => "--fk-c",
        }
    }

    /// The class a web or site renderer puts on the role's run.
    #[must_use]
    pub const fn class(self) -> &'static str {
        match self {
            Self::Keyword => "sx-k",
            Self::String => "sx-s",
            Self::Comment => "sx-c",
            Self::Number => "sx-n",
            Self::Type => "sx-t",
        }
    }
}

/// How one language's code is read into coloured runs.
#[derive(Clone, Copy, Debug, Serialize)]
pub struct CodeLang {
    pub names: &'static [&'static str],
    pub words: &'static [&'static str],
    pub line: &'static [&'static str],
    pub block: Option<(&'static str, &'static str)>,
    pub quotes: &'static str,
    pub multi: &'static str,
    pub lead: &'static [(&'static str, Syntax)],
    pub caps: bool,
    pub calls: bool,
    pub vars: bool,
    pub tags: bool,
    pub nocase: bool,
    pub numbers: bool,
}

const PLAIN: CodeLang = CodeLang {
    names: &[],
    words: &[],
    line: &[],
    block: None,
    quotes: "",
    multi: "",
    lead: &[],
    caps: false,
    calls: false,
    vars: false,
    tags: false,
    nocase: false,
    numbers: true,
};

const C_BLOCK: Option<(&str, &str)> = Some(("/*", "*/"));

/// The languages a `Part::Code` `lang` is coloured for; any other draws plain.
pub const LANGS: [CodeLang; 12] = [
    CodeLang {
        names: &["rust", "rs"],
        words: &[
            "as", "async", "await", "break", "const", "continue", "crate", "dyn", "else", "enum", "extern", "false",
            "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod", "move", "mut", "pub", "ref", "return",
            "self", "Self", "static", "struct", "super", "trait", "true", "type", "unsafe", "use", "where", "while",
        ],
        line: &["//"],
        block: C_BLOCK,
        quotes: "\"",
        multi: "\"",
        caps: true,
        calls: true,
        ..PLAIN
    },
    CodeLang {
        names: &["ts", "typescript", "tsx", "js", "javascript", "jsx", "mjs", "cjs"],
        words: &[
            "as",
            "async",
            "await",
            "break",
            "case",
            "catch",
            "class",
            "const",
            "continue",
            "debugger",
            "default",
            "delete",
            "do",
            "else",
            "enum",
            "export",
            "extends",
            "false",
            "finally",
            "for",
            "from",
            "function",
            "if",
            "implements",
            "import",
            "in",
            "instanceof",
            "interface",
            "let",
            "new",
            "null",
            "of",
            "private",
            "protected",
            "public",
            "readonly",
            "return",
            "static",
            "super",
            "switch",
            "this",
            "throw",
            "true",
            "try",
            "type",
            "typeof",
            "undefined",
            "var",
            "void",
            "while",
            "yield",
        ],
        line: &["//"],
        block: C_BLOCK,
        quotes: "\"'`",
        multi: "`",
        caps: true,
        calls: true,
        ..PLAIN
    },
    CodeLang {
        names: &["json", "jsonc", "json5"],
        words: &["true", "false", "null"],
        line: &["//"],
        quotes: "\"",
        ..PLAIN
    },
    CodeLang {
        names: &["markdown", "md"],
        quotes: "`",
        lead: &[("#", Syntax::Keyword), (">", Syntax::Comment)],
        numbers: false,
        ..PLAIN
    },
    CodeLang {
        names: &["toml"],
        words: &["true", "false"],
        line: &["#"],
        quotes: "\"'",
        lead: &[("[", Syntax::Type)],
        ..PLAIN
    },
    CodeLang {
        names: &["sh", "shell", "bash", "zsh", "console"],
        words: &[
            "if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "function",
            "in", "return", "export", "local", "set",
        ],
        line: &["#"],
        quotes: "\"'",
        vars: true,
        ..PLAIN
    },
    CodeLang {
        names: &["swift"],
        words: &[
            "actor",
            "any",
            "as",
            "async",
            "await",
            "break",
            "case",
            "catch",
            "class",
            "continue",
            "default",
            "defer",
            "do",
            "else",
            "enum",
            "extension",
            "false",
            "fileprivate",
            "for",
            "func",
            "guard",
            "if",
            "import",
            "in",
            "init",
            "internal",
            "let",
            "nil",
            "private",
            "protocol",
            "public",
            "return",
            "self",
            "Self",
            "some",
            "static",
            "struct",
            "switch",
            "throw",
            "throws",
            "true",
            "try",
            "var",
            "where",
            "while",
        ],
        line: &["//"],
        block: C_BLOCK,
        quotes: "\"",
        caps: true,
        calls: true,
        ..PLAIN
    },
    CodeLang {
        names: &["python", "py"],
        words: &[
            "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else",
            "except", "False", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "None",
            "nonlocal", "not", "or", "pass", "raise", "return", "True", "try", "while", "with", "yield",
        ],
        line: &["#"],
        quotes: "\"'",
        caps: true,
        calls: true,
        ..PLAIN
    },
    CodeLang {
        names: &["sql"],
        words: &[
            "select",
            "from",
            "where",
            "insert",
            "into",
            "values",
            "update",
            "set",
            "delete",
            "create",
            "table",
            "drop",
            "alter",
            "index",
            "join",
            "left",
            "right",
            "inner",
            "outer",
            "on",
            "and",
            "or",
            "not",
            "null",
            "as",
            "order",
            "by",
            "group",
            "having",
            "limit",
            "offset",
            "primary",
            "key",
            "references",
            "default",
            "distinct",
            "union",
            "all",
            "case",
            "when",
            "then",
            "else",
            "end",
            "is",
            "in",
            "like",
            "exists",
        ],
        line: &["--"],
        block: C_BLOCK,
        quotes: "'",
        nocase: true,
        ..PLAIN
    },
    CodeLang {
        names: &["css", "scss"],
        block: C_BLOCK,
        quotes: "\"'",
        calls: true,
        ..PLAIN
    },
    CodeLang {
        names: &["html", "xml", "svg"],
        block: Some(("<!--", "-->")),
        quotes: "\"",
        tags: true,
        numbers: false,
        ..PLAIN
    },
    CodeLang {
        names: &["yaml", "yml"],
        words: &["true", "false", "null"],
        line: &["#"],
        quotes: "\"",
        ..PLAIN
    },
];

/// The language a fence's `lang` names, matched without case; `None` draws plain.
#[must_use]
pub fn code_lang(name: &str) -> Option<&'static CodeLang> {
    let name = name.trim().to_ascii_lowercase();
    LANGS.iter().find(|l| l.names.contains(&name.as_str()))
}

/// One drawn run: its role (`None`: the plain text colour) and its text.
pub type Run = (Option<Syntax>, String);

/// The coloured runs of each line of `text` read as `lang`; an unknown or missing `lang` gives each line as one plain run.
#[must_use]
pub fn code_lines(lang: Option<&str>, text: &str) -> Vec<Vec<Run>> {
    let runs = match lang.and_then(code_lang) {
        Some(l) => Scan::new(l, text).runs(),
        None => vec![(None, text.to_string())],
    };
    let mut lines: Vec<Vec<Run>> = vec![vec![]];
    for (role, t) in runs {
        for (i, piece) in t.split('\n').enumerate() {
            if i > 0 {
                lines.push(vec![]);
            }
            if !piece.is_empty() {
                if let Some(line) = lines.last_mut() {
                    line.push((role, piece.to_string()));
                }
            }
        }
    }
    lines
}

const fn wordy(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_'
}

struct Scan<'a> {
    lang: &'a CodeLang,
    c: Vec<char>,
    i: usize,
    out: Vec<Run>,
}

impl<'a> Scan<'a> {
    fn new(lang: &'a CodeLang, text: &str) -> Self {
        Self {
            lang,
            c: text.chars().collect(),
            i: 0,
            out: vec![],
        }
    }

    fn at(&self, i: usize) -> char {
        self.c.get(i).copied().unwrap_or('\0')
    }

    fn starts(&self, i: usize, s: &str) -> bool {
        !s.is_empty() && s.chars().enumerate().all(|(k, ch)| self.c.get(i + k) == Some(&ch))
    }

    fn after_word(&self, i: usize) -> bool {
        i > 0 && (wordy(self.at(i - 1)) || self.at(i - 1) == '$')
    }

    fn line_end(&self, i: usize) -> usize {
        (i..self.c.len()).find(|&j| self.at(j) == '\n').unwrap_or(self.c.len())
    }

    fn push(&mut self, role: Option<Syntax>, to: usize) {
        let to = to.min(self.c.len()).max(self.i);
        let text: String = self.c.get(self.i..to).unwrap_or_default().iter().collect();
        self.i = to;
        if text.is_empty() {
            return;
        }
        match self.out.last_mut() {
            Some((r, t)) if *r == role => t.push_str(&text),
            _ => self.out.push((role, text)),
        }
    }

    fn runs(mut self) -> Vec<Run> {
        while self.i < self.c.len() {
            self.step();
        }
        self.out
    }

    fn step(&mut self) {
        let (lang, i) = (self.lang, self.i);
        if i == 0 || self.at(i - 1) == '\n' {
            let lead = (i..self.c.len())
                .find(|&j| !matches!(self.at(j), ' ' | '\t'))
                .unwrap_or(i);
            if let Some(&(_, role)) = lang.lead.iter().find(|(p, _)| self.starts(lead, p)) {
                self.push(None, lead);
                let end = self.line_end(lead);
                return self.push(Some(role), end);
            }
        }
        if !self.after_word(i) && lang.line.iter().any(|m| self.starts(i, m)) {
            let end = self.line_end(i);
            return self.push(Some(Syntax::Comment), end);
        }
        if let Some((open, shut)) = lang.block.filter(|(open, _)| self.starts(i, open)) {
            let from = i + open.chars().count();
            let end = (from..self.c.len()).find(|&j| self.starts(j, shut));
            let to = end.map_or(self.c.len(), |j| j + shut.chars().count());
            return self.push(Some(Syntax::Comment), to);
        }
        let ch = self.at(i);
        if lang.quotes.contains(ch) {
            return self.string(ch);
        }
        if lang.numbers && ch.is_ascii_digit() && !self.after_word(i) {
            let end = (i..self.c.len()).find(|&j| !(wordy(self.at(j)) || self.at(j) == '.'));
            return self.push(Some(Syntax::Number), end.unwrap_or(self.c.len()));
        }
        if lang.vars && ch == '$' && (wordy(self.at(i + 1)) || self.at(i + 1) == '{') {
            let end = if self.at(i + 1) == '{' {
                (i..self.line_end(i))
                    .find(|&j| self.at(j) == '}')
                    .map_or(self.line_end(i), |j| j + 1)
            } else {
                (i + 1..self.c.len())
                    .find(|&j| !wordy(self.at(j)))
                    .unwrap_or(self.c.len())
            };
            return self.push(Some(Syntax::Type), end);
        }
        if lang.tags && ch == '<' {
            let name = if self.at(i + 1) == '/' { i + 2 } else { i + 1 };
            if self.at(name).is_ascii_alphabetic() {
                self.push(None, name);
                let end = (name..self.c.len()).find(|&j| !(wordy(self.at(j)) || matches!(self.at(j), '-' | ':')));
                return self.push(Some(Syntax::Keyword), end.unwrap_or(self.c.len()));
            }
        }
        if ch.is_ascii_alphabetic() || ch == '_' {
            return self.word();
        }
        self.push(None, i + 1);
    }

    fn string(&mut self, quote: char) {
        let mut j = self.i + 1;
        while j < self.c.len() {
            let ch = self.at(j);
            if ch == '\\' {
                j += 2;
                continue;
            }
            if ch == quote {
                j += 1;
                break;
            }
            if ch == '\n' && !self.lang.multi.contains(quote) {
                break;
            }
            j += 1;
        }
        self.push(Some(Syntax::String), j);
    }

    fn word(&mut self) {
        let (lang, i) = (self.lang, self.i);
        let end = (i..self.c.len()).find(|&j| !wordy(self.at(j))).unwrap_or(self.c.len());
        let w: String = self.c.get(i..end).unwrap_or_default().iter().collect();
        let key = if lang.nocase { w.to_ascii_lowercase() } else { w.clone() };
        let next = self.at(end);
        let called = next == '(' || (next == '!' && matches!(self.at(end + 1), '(' | '[' | '{'));
        let role = if lang.words.contains(&key.as_str()) {
            Some(Syntax::Keyword)
        } else if (lang.caps && w.starts_with(|c: char| c.is_ascii_uppercase())) || (lang.calls && called) {
            Some(Syntax::Type)
        } else {
            None
        };
        self.push(role, end);
    }
}
