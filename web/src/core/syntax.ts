import { type CodeLang, langs, type Role, roles } from "../gen/syntax.ts";

/// One drawn run: its role (null: the plain text colour) and its text.
export type Run = readonly [Role | null, string];

/// The language a fence's `lang` names, matched without case; undefined draws plain.
export const codeLang = (name: string | null | undefined): CodeLang | undefined => {
  const n = name?.trim().toLowerCase();
  return n ? langs.find((l) => l.names.includes(n)) : undefined;
};

/// The class a renderer puts on a role's run.
export const roleClass = (r: Role): string => roles[r].class;

const wordy = (c: string): boolean => /^[A-Za-z0-9_]$/.test(c);

class Scan {
  readonly lang: CodeLang;
  readonly c: string[];
  i = 0;
  readonly out: [Role | null, string][] = [];
  constructor(lang: CodeLang, text: string) {
    this.lang = lang;
    this.c = Array.from(text);
  }
  at(i: number): string {
    return this.c[i] ?? "\0";
  }
  starts(i: number, s: string): boolean {
    return s !== "" && Array.from(s).every((ch, k) => this.c[i + k] === ch);
  }
  afterWord(i: number): boolean {
    return i > 0 && (wordy(this.at(i - 1)) || this.at(i - 1) === "$");
  }
  find(from: number, to: number, f: (j: number) => boolean): number | undefined {
    for (let j = from; j < to; j++) if (f(j)) return j;
    return undefined;
  }
  lineEnd(i: number): number {
    return this.find(i, this.c.length, (j) => this.at(j) === "\n") ?? this.c.length;
  }
  push(role: Role | null, to: number): void {
    const end = Math.max(Math.min(to, this.c.length), this.i);
    const text = this.c.slice(this.i, end).join("");
    this.i = end;
    if (!text) return;
    const last = this.out[this.out.length - 1];
    if (last && last[0] === role) last[1] += text;
    else this.out.push([role, text]);
  }
  runs(): Run[] {
    while (this.i < this.c.length) this.step();
    return this.out;
  }
  step(): void {
    const { lang, i } = this;
    const n = this.c.length;
    if (this.lead()) return;
    if (!this.afterWord(i) && lang.line.some((m) => this.starts(i, m))) return this.push("comment", this.lineEnd(i));
    if (lang.block && this.starts(i, lang.block[0])) {
      const [open, shut] = lang.block;
      const end = this.find(i + Array.from(open).length, n, (j) => this.starts(j, shut));
      return this.push("comment", end === undefined ? n : end + Array.from(shut).length);
    }
    const ch = this.at(i);
    if (lang.quotes.includes(ch)) return this.string(ch);
    if (lang.numbers && /^[0-9]$/.test(ch) && !this.afterWord(i)) return this.push("number", this.find(i, n, (j) => !(wordy(this.at(j)) || this.at(j) === ".")) ?? n);
    if (lang.vars && ch === "$" && (wordy(this.at(i + 1)) || this.at(i + 1) === "{")) return this.push("type", this.varEnd(i));
    if (lang.tags && ch === "<" && this.tag()) return;
    if (/^[A-Za-z_]$/.test(ch)) return this.word();
    this.push(null, i + 1);
  }
  lead(): boolean {
    const i = this.i;
    if (i !== 0 && this.at(i - 1) !== "\n") return false;
    const lead = this.find(i, this.c.length, (j) => this.at(j) !== " " && this.at(j) !== "\t") ?? i;
    const hit = this.lang.lead.find(([p]) => this.starts(lead, p));
    if (!hit) return false;
    this.push(null, lead);
    this.push(hit[1], this.lineEnd(lead));
    return true;
  }
  varEnd(i: number): number {
    if (this.at(i + 1) !== "{") return this.find(i + 1, this.c.length, (j) => !wordy(this.at(j))) ?? this.c.length;
    const le = this.lineEnd(i);
    const brace = this.find(i, le, (j) => this.at(j) === "}");
    return brace === undefined ? le : brace + 1;
  }
  tag(): boolean {
    const name = this.at(this.i + 1) === "/" ? this.i + 2 : this.i + 1;
    if (!/^[A-Za-z]$/.test(this.at(name))) return false;
    this.push(null, name);
    this.push("keyword", this.find(name, this.c.length, (j) => !(wordy(this.at(j)) || this.at(j) === "-" || this.at(j) === ":")) ?? this.c.length);
    return true;
  }
  string(quote: string): void {
    let j = this.i + 1;
    while (j < this.c.length) {
      const ch = this.at(j);
      if (ch === "\\") {
        j += 2;
        continue;
      }
      if (ch === quote) {
        j += 1;
        break;
      }
      if (ch === "\n" && !this.lang.multi.includes(quote)) break;
      j += 1;
    }
    this.push("string", j);
  }
  word(): void {
    const { lang, i } = this;
    const n = this.c.length;
    const end = this.find(i, n, (j) => !wordy(this.at(j))) ?? n;
    const w = this.c.slice(i, end).join("");
    const key = lang.nocase ? w.toLowerCase() : w;
    const next = this.at(end);
    const called = next === "(" || (next === "!" && "([{".includes(this.at(end + 1)));
    let role: Role | null = null;
    if (lang.words.includes(key)) role = "keyword";
    else if ((lang.caps && /^[A-Z]/.test(w)) || (lang.calls && called)) role = "type";
    this.push(role, end);
  }
}

/// The coloured runs of each line of `text` read as `lang`; an unknown or missing `lang` gives each line as one plain run.
export function codeLines(lang: string | null | undefined, text: string): Run[][] {
  const l = codeLang(lang);
  const runs: Run[] = l ? new Scan(l, text).runs() : [[null, text]];
  const lines: [Role | null, string][][] = [[]];
  for (const [role, t] of runs) {
    t.split("\n").forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece) lines[lines.length - 1]?.push([role, piece]);
    });
  }
  return lines;
}
