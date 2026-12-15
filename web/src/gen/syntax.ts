export type Role = "keyword" | "string" | "comment" | "number" | "type";

export type CodeLang = { names: readonly string[]; words: readonly string[]; line: readonly string[]; block: readonly [string, string] | null; quotes: string; multi: string; lead: readonly (readonly [string, Role])[]; caps: boolean; calls: boolean; vars: boolean; tags: boolean; nocase: boolean; numbers: boolean };

export const roles: Record<Role, { shade: string; class: string }> = { keyword: { shade: "--fk-p", class: "sx-k" }, string: { shade: "--fk-g", class: "sx-s" }, comment: { shade: "--mute", class: "sx-c" }, number: { shade: "--fk-a", class: "sx-n" }, type: { shade: "--fk-c", class: "sx-t" } };

export const langs: readonly CodeLang[] = [
  {
    "names": [
      "rust",
      "rs"
    ],
    "words": [
      "as",
      "async",
      "await",
      "break",
      "const",
      "continue",
      "crate",
      "dyn",
      "else",
      "enum",
      "extern",
      "false",
      "fn",
      "for",
      "if",
      "impl",
      "in",
      "let",
      "loop",
      "match",
      "mod",
      "move",
      "mut",
      "pub",
      "ref",
      "return",
      "self",
      "Self",
      "static",
      "struct",
      "super",
      "trait",
      "true",
      "type",
      "unsafe",
      "use",
      "where",
      "while"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "\"",
    "multi": "\"",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "ts",
      "typescript",
      "tsx",
      "js",
      "javascript",
      "jsx",
      "mjs",
      "cjs"
    ],
    "words": [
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
      "yield"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "\"'`",
    "multi": "`",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "json",
      "jsonc",
      "json5"
    ],
    "words": [
      "true",
      "false",
      "null"
    ],
    "line": [
      "//"
    ],
    "block": null,
    "quotes": "\"",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "markdown",
      "md"
    ],
    "words": [],
    "line": [],
    "block": null,
    "quotes": "`",
    "multi": "",
    "lead": [
      [
        "#",
        "keyword"
      ],
      [
        ">",
        "comment"
      ]
    ],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": false
  },
  {
    "names": [
      "toml"
    ],
    "words": [
      "true",
      "false"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": "\"'",
    "multi": "",
    "lead": [
      [
        "[",
        "type"
      ]
    ],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "sh",
      "shell",
      "bash",
      "zsh",
      "console"
    ],
    "words": [
      "if",
      "then",
      "else",
      "elif",
      "fi",
      "for",
      "while",
      "until",
      "do",
      "done",
      "case",
      "esac",
      "function",
      "in",
      "return",
      "export",
      "local",
      "set"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": "\"'",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": true,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "swift"
    ],
    "words": [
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
      "while"
    ],
    "line": [
      "//"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "\"",
    "multi": "",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "python",
      "py"
    ],
    "words": [
      "and",
      "as",
      "assert",
      "async",
      "await",
      "break",
      "class",
      "continue",
      "def",
      "del",
      "elif",
      "else",
      "except",
      "False",
      "finally",
      "for",
      "from",
      "global",
      "if",
      "import",
      "in",
      "is",
      "lambda",
      "None",
      "nonlocal",
      "not",
      "or",
      "pass",
      "raise",
      "return",
      "True",
      "try",
      "while",
      "with",
      "yield"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": "\"'",
    "multi": "",
    "lead": [],
    "caps": true,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "sql"
    ],
    "words": [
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
      "exists"
    ],
    "line": [
      "--"
    ],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "'",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": true,
    "numbers": true
  },
  {
    "names": [
      "css",
      "scss"
    ],
    "words": [],
    "line": [],
    "block": [
      "/*",
      "*/"
    ],
    "quotes": "\"'",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": true,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  },
  {
    "names": [
      "html",
      "xml",
      "svg"
    ],
    "words": [],
    "line": [],
    "block": [
      "<!--",
      "-->"
    ],
    "quotes": "\"",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": true,
    "nocase": false,
    "numbers": false
  },
  {
    "names": [
      "yaml",
      "yml"
    ],
    "words": [
      "true",
      "false",
      "null"
    ],
    "line": [
      "#"
    ],
    "block": null,
    "quotes": "\"",
    "multi": "",
    "lead": [],
    "caps": false,
    "calls": false,
    "vars": false,
    "tags": false,
    "nocase": false,
    "numbers": true
  }
];
