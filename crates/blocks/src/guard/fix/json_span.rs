#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct Span {
    pub(crate) start: usize,
    pub(crate) end: usize,
}

#[derive(Clone, Debug)]
pub(crate) struct JsonNode {
    pub(crate) span: Span,
    pub(crate) kind: JsonKind,
}

#[derive(Clone, Debug)]
pub(crate) enum JsonKind {
    Object(Vec<(String, Span, JsonNode)>),
    Array(Vec<JsonNode>),
    Scalar,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct TextEdit {
    pub(crate) start: usize,
    pub(crate) end: usize,
    pub(crate) replacement: String,
}

struct Parser<'a> {
    src: &'a str,
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn new(src: &'a str) -> Self {
        Self {
            src,
            bytes: src.as_bytes(),
            pos: 0,
        }
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn skip_ws(&mut self) {
        while let Some(b) = self.peek() {
            if matches!(b, b' ' | b'\t' | b'\r' | b'\n') {
                self.pos += 1;
            } else {
                break;
            }
        }
    }

    fn parse_value(&mut self) -> Option<JsonNode> {
        self.skip_ws();
        match self.peek()? {
            b'{' => self.parse_object(),
            b'[' => self.parse_array(),
            b'"' => self.parse_string().map(|span| JsonNode {
                span,
                kind: JsonKind::Scalar,
            }),
            _ => self.parse_primitive(),
        }
    }

    fn parse_string(&mut self) -> Option<Span> {
        let start = self.pos;
        if self.peek()? != b'"' {
            return None;
        }
        self.pos += 1;
        while let Some(b) = self.peek() {
            self.pos += 1;
            if b == b'\\' {
                if self.pos < self.bytes.len() {
                    self.pos += 1;
                } else {
                    return None;
                }
            } else if b == b'"' {
                return Some(Span { start, end: self.pos });
            }
        }
        None
    }

    fn parse_primitive(&mut self) -> Option<JsonNode> {
        let start = self.pos;
        while let Some(b) = self.peek() {
            if matches!(b, b' ' | b'\t' | b'\r' | b'\n' | b',' | b'}' | b']') {
                break;
            }
            self.pos += 1;
        }
        (self.pos > start).then_some(JsonNode {
            span: Span { start, end: self.pos },
            kind: JsonKind::Scalar,
        })
    }

    fn parse_object(&mut self) -> Option<JsonNode> {
        let start = self.pos;
        self.pos += 1;
        let mut fields = vec![];
        self.skip_ws();
        if self.peek() == Some(b'}') {
            self.pos += 1;
            return Some(JsonNode {
                span: Span { start, end: self.pos },
                kind: JsonKind::Object(fields),
            });
        }
        loop {
            self.skip_ws();
            let key_span = self.parse_string()?;
            let raw_key = self.src.get(key_span.start..key_span.end)?;
            let key: String = serde_json::from_str(raw_key).ok()?;
            self.skip_ws();
            if self.peek()? != b':' {
                return None;
            }
            self.pos += 1;
            let val = self.parse_value()?;
            fields.push((key, key_span, val));
            self.skip_ws();
            match self.peek()? {
                b',' => self.pos += 1,
                b'}' => {
                    self.pos += 1;
                    return Some(JsonNode {
                        span: Span { start, end: self.pos },
                        kind: JsonKind::Object(fields),
                    });
                }
                _ => return None,
            }
        }
    }

    fn parse_array(&mut self) -> Option<JsonNode> {
        let start = self.pos;
        self.pos += 1;
        let mut items = vec![];
        self.skip_ws();
        if self.peek() == Some(b']') {
            self.pos += 1;
            return Some(JsonNode {
                span: Span { start, end: self.pos },
                kind: JsonKind::Array(items),
            });
        }
        loop {
            let item = self.parse_value()?;
            items.push(item);
            self.skip_ws();
            match self.peek()? {
                b',' => self.pos += 1,
                b']' => {
                    self.pos += 1;
                    return Some(JsonNode {
                        span: Span { start, end: self.pos },
                        kind: JsonKind::Array(items),
                    });
                }
                _ => return None,
            }
        }
    }
}

pub(crate) fn parse(src: &str) -> Option<JsonNode> {
    let mut p = Parser::new(src);
    let node = p.parse_value()?;
    p.skip_ws();
    (p.pos == p.bytes.len()).then_some(node)
}

fn unescape_ptr(seg: &str) -> String {
    seg.replace("~1", "/").replace("~0", "~")
}

pub(crate) fn escape_ptr(seg: &str) -> String {
    seg.replace('~', "~0").replace('/', "~1")
}

impl JsonNode {
    pub(crate) fn locate(&self, pointer: &str) -> Option<&Self> {
        if pointer.is_empty() {
            return Some(self);
        }
        let rest = pointer.strip_prefix('/')?;
        let mut cur = self;
        for raw_seg in rest.split('/') {
            let seg = unescape_ptr(raw_seg);
            cur = match &cur.kind {
                JsonKind::Object(fields) => fields.iter().find(|(k, _, _)| *k == seg).map(|(_, _, v)| v)?,
                JsonKind::Array(items) => items.get(seg.parse::<usize>().ok()?)?,
                JsonKind::Scalar => return None,
            };
        }
        Some(cur)
    }

    pub(crate) fn field_span(&self, key: &str) -> Option<(Span, &Self)> {
        let JsonKind::Object(fields) = &self.kind else {
            return None;
        };
        fields.iter().find(|(k, _, _)| k == key).map(|(_, ks, v)| (*ks, v))
    }
}

pub(crate) fn line_of(text: &str, offset: usize) -> u32 {
    let prefix = text.get(..offset).unwrap_or_default();
    let count = prefix.bytes().filter(|b| *b == b'\n').count();
    u32::try_from(count + 1).unwrap_or(u32::MAX)
}

pub(crate) fn indent_of(text: &str, offset: usize) -> String {
    let before = text.get(..offset).unwrap_or_default();
    let line_start = before.rfind('\n').map_or(0, |i| i + 1);
    let line = text.get(line_start..offset).unwrap_or_default();
    line.chars().take_while(|c| *c == ' ' || *c == '\t').collect()
}

pub(crate) fn reindent(snippet: &str, from_indent: &str, to_indent: &str) -> String {
    let mut lines = snippet.split('\n');
    let Some(first) = lines.next() else {
        return String::new();
    };
    let mut out = String::from(first);
    for line in lines {
        out.push('\n');
        if line.is_empty() {
            continue;
        }
        let stripped = line.strip_prefix(from_indent).unwrap_or(line);
        out.push_str(to_indent);
        out.push_str(stripped);
    }
    out
}

pub(crate) fn indent_block(snippet: &str, indent: &str) -> String {
    let mut lines = snippet.split('\n');
    let Some(first) = lines.next() else {
        return String::new();
    };
    let mut out = String::from(first);
    for line in lines {
        out.push('\n');
        if !line.is_empty() {
            out.push_str(indent);
            out.push_str(line);
        }
    }
    out
}

pub(crate) fn insert_field(
    text: &str,
    obj: &JsonNode,
    after_key: Option<&str>,
    key: &str,
    val_json: &str,
) -> Option<TextEdit> {
    let JsonKind::Object(fields) = &obj.kind else {
        return None;
    };
    let encoded_key = serde_json::to_string(key).ok()?;
    let slice = text.get(obj.span.start..obj.span.end)?;
    let multiline = slice.contains('\n');
    if let Some(target) = after_key {
        if let Some((_, key_span, val_node)) = fields.iter().find(|(k, _, _)| k == target) {
            if multiline {
                let indent = indent_of(text, key_span.start);
                return Some(TextEdit {
                    start: val_node.span.end,
                    end: val_node.span.end,
                    replacement: format!(",\n{indent}{encoded_key}: {val_json}"),
                });
            }
            return Some(TextEdit {
                start: val_node.span.end,
                end: val_node.span.end,
                replacement: format!(", {encoded_key}: {val_json}"),
            });
        }
    }
    let Some((_, last_key_span, last_val)) = fields.last() else {
        let base_indent = indent_of(text, obj.span.start);
        let replacement = if multiline {
            format!("{{\n{base_indent}  {encoded_key}: {val_json}\n{base_indent}}}")
        } else {
            format!("{{ {encoded_key}: {val_json} }}")
        };
        return Some(TextEdit {
            start: obj.span.start,
            end: obj.span.end,
            replacement,
        });
    };
    if multiline {
        let indent = indent_of(text, last_key_span.start);
        Some(TextEdit {
            start: last_val.span.end,
            end: last_val.span.end,
            replacement: format!(",\n{indent}{encoded_key}: {val_json}"),
        })
    } else {
        Some(TextEdit {
            start: last_val.span.end,
            end: last_val.span.end,
            replacement: format!(", {encoded_key}: {val_json}"),
        })
    }
}

pub(crate) fn remove_array_item(arr: &JsonNode, index: usize) -> Option<TextEdit> {
    let JsonKind::Array(items) = &arr.kind else {
        return None;
    };
    let target = items.get(index)?;
    if items.len() == 1 {
        let inner_start = arr.span.start + 1;
        let inner_end = arr.span.end.checked_sub(1)?;
        return Some(TextEdit {
            start: inner_start,
            end: inner_end,
            replacement: String::new(),
        });
    }
    if let Some(next) = items.get(index + 1) {
        return Some(TextEdit {
            start: target.span.start,
            end: next.span.start,
            replacement: String::new(),
        });
    }
    let prev = items.get(index.checked_sub(1)?)?;
    Some(TextEdit {
        start: prev.span.end,
        end: target.span.end,
        replacement: String::new(),
    })
}

pub(crate) fn remove_object_field(obj: &JsonNode, key: &str) -> Option<TextEdit> {
    let JsonKind::Object(fields) = &obj.kind else {
        return None;
    };
    let idx = fields.iter().position(|(k, _, _)| k == key)?;
    let (_, key_span, val_node) = fields.get(idx)?;
    if fields.len() == 1 {
        return Some(TextEdit {
            start: obj.span.start + 1,
            end: obj.span.end.checked_sub(1)?,
            replacement: String::new(),
        });
    }
    if let Some((_, next_key, _)) = fields.get(idx + 1) {
        return Some(TextEdit {
            start: key_span.start,
            end: next_key.start,
            replacement: String::new(),
        });
    }
    let (_, _, prev_val) = fields.get(idx.checked_sub(1)?)?;
    Some(TextEdit {
        start: prev_val.span.end,
        end: val_node.span.end,
        replacement: String::new(),
    })
}

pub(crate) fn apply_edits(text: &str, edits: &[TextEdit]) -> Option<String> {
    let mut sorted = edits.to_vec();
    sorted.sort_by(|a, b| b.start.cmp(&a.start).then_with(|| b.end.cmp(&a.end)));
    let mut prev_start = text.len();
    for e in &sorted {
        if e.start > e.end || e.end > prev_start {
            return None;
        }
        prev_start = e.start;
    }
    let mut out = text.to_owned();
    for e in sorted {
        out.replace_range(e.start..e.end, &e.replacement);
    }
    Some(out)
}
