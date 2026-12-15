public enum SyntaxRole: String, Sendable, CaseIterable {
    case keyword, string, comment, number, type
}

public struct CodeLang: Sendable {
    public let names: [String]
    public let words: [String]
    public let line: [String]
    public let block: (String, String)?
    public let quotes: String
    public let multi: String
    public let lead: [(String, SyntaxRole)]
    public let caps: Bool
    public let calls: Bool
    public let vars: Bool
    public let tags: Bool
    public let nocase: Bool
    public let numbers: Bool
    public init(names: [String], words: [String], line: [String], block: (String, String)?, quotes: String, multi: String, lead: [(String, SyntaxRole)], caps: Bool, calls: Bool, vars: Bool, tags: Bool, nocase: Bool, numbers: Bool) {
        self.names = names
        self.words = words
        self.line = line
        self.block = block
        self.quotes = quotes
        self.multi = multi
        self.lead = lead
        self.caps = caps
        self.calls = calls
        self.vars = vars
        self.tags = tags
        self.nocase = nocase
        self.numbers = numbers
    }
}

public enum CodeLangs {
    public static let all: [CodeLang] = [
        CodeLang(names: ["rust","rs"], words: ["as","async","await","break","const","continue","crate","dyn","else","enum","extern","false","fn","for","if","impl","in","let","loop","match","mod","move","mut","pub","ref","return","self","Self","static","struct","super","trait","true","type","unsafe","use","where","while"], line: ["//"], block: ("/*", "*/"), quotes: "\"", multi: "\"", lead: [], caps: true, calls: true, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["ts","typescript","tsx","js","javascript","jsx","mjs","cjs"], words: ["as","async","await","break","case","catch","class","const","continue","debugger","default","delete","do","else","enum","export","extends","false","finally","for","from","function","if","implements","import","in","instanceof","interface","let","new","null","of","private","protected","public","readonly","return","static","super","switch","this","throw","true","try","type","typeof","undefined","var","void","while","yield"], line: ["//"], block: ("/*", "*/"), quotes: "\"'`", multi: "`", lead: [], caps: true, calls: true, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["json","jsonc","json5"], words: ["true","false","null"], line: ["//"], block: nil, quotes: "\"", multi: "", lead: [], caps: false, calls: false, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["markdown","md"], words: [], line: [], block: nil, quotes: "`", multi: "", lead: [("#", .keyword), (">", .comment)], caps: false, calls: false, vars: false, tags: false, nocase: false, numbers: false),
        CodeLang(names: ["toml"], words: ["true","false"], line: ["#"], block: nil, quotes: "\"'", multi: "", lead: [("[", .type)], caps: false, calls: false, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["sh","shell","bash","zsh","console"], words: ["if","then","else","elif","fi","for","while","until","do","done","case","esac","function","in","return","export","local","set"], line: ["#"], block: nil, quotes: "\"'", multi: "", lead: [], caps: false, calls: false, vars: true, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["swift"], words: ["actor","any","as","async","await","break","case","catch","class","continue","default","defer","do","else","enum","extension","false","fileprivate","for","func","guard","if","import","in","init","internal","let","nil","private","protocol","public","return","self","Self","some","static","struct","switch","throw","throws","true","try","var","where","while"], line: ["//"], block: ("/*", "*/"), quotes: "\"", multi: "", lead: [], caps: true, calls: true, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["python","py"], words: ["and","as","assert","async","await","break","class","continue","def","del","elif","else","except","False","finally","for","from","global","if","import","in","is","lambda","None","nonlocal","not","or","pass","raise","return","True","try","while","with","yield"], line: ["#"], block: nil, quotes: "\"'", multi: "", lead: [], caps: true, calls: true, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["sql"], words: ["select","from","where","insert","into","values","update","set","delete","create","table","drop","alter","index","join","left","right","inner","outer","on","and","or","not","null","as","order","by","group","having","limit","offset","primary","key","references","default","distinct","union","all","case","when","then","else","end","is","in","like","exists"], line: ["--"], block: ("/*", "*/"), quotes: "'", multi: "", lead: [], caps: false, calls: false, vars: false, tags: false, nocase: true, numbers: true),
        CodeLang(names: ["css","scss"], words: [], line: [], block: ("/*", "*/"), quotes: "\"'", multi: "", lead: [], caps: false, calls: true, vars: false, tags: false, nocase: false, numbers: true),
        CodeLang(names: ["html","xml","svg"], words: [], line: [], block: ("<!--", "-->"), quotes: "\"", multi: "", lead: [], caps: false, calls: false, vars: false, tags: true, nocase: false, numbers: false),
        CodeLang(names: ["yaml","yml"], words: ["true","false","null"], line: ["#"], block: nil, quotes: "\"", multi: "", lead: [], caps: false, calls: false, vars: false, tags: false, nocase: false, numbers: true),
    ]
}
