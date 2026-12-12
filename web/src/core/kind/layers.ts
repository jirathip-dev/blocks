import type { Place, Plan } from "./diagram.ts";

type Blk = Record<string, unknown>;
type Pt = [number, number];
type Link = { from: string; to: string; cycle: boolean };
type Metrics = { cls: string; width: number; height: number; gap: number; rowGap: number; gutter: number };

const WIDE: Metrics = { cls: "wide layers", width: 168, height: 54, gap: 28, rowGap: 40, gutter: 18 };
const PHONE: Metrics = { cls: "phone layers", width: 100, height: 50, gap: 12, rowGap: 32, gutter: 12 };
const TOP = 28;
const LIFT = 28;
const LOOP = 14;
const isObj = (v: unknown): v is Blk => typeof v === "object" && v !== null && !Array.isArray(v);
const obj = (v: unknown): Blk => (isObj(v) ? v : {});
const words = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

function read(b: Blk) {
  const raw = b["nodes"];
  const list = Array.isArray(raw) ? raw.map(obj).filter((n) => typeof n["id"] === "string") : Object.keys(obj(raw)).sort().map((k) => ({ ...obj(obj(raw)[k]), id: k }));
  const nodes = new Map<string, Blk>();
  for (const n of list) if (!nodes.has(String(n["id"]))) nodes.set(String(n["id"]), n);
  const links: Link[] = [];
  for (const e of Array.isArray(b["edges"]) ? b["edges"].map(obj) : []) {
    const from = String(e["from"]), to = String(e["to"]);
    if (nodes.has(from) && nodes.has(to) && !links.some((l) => l.from === from && l.to === to)) links.push({ from, to, cycle: false });
  }
  const reaches = (a: string, z: string) => {
    const seen = new Set<string>(), todo = [a];
    for (let n = todo.pop(); n !== undefined; n = todo.pop())
      for (const l of links)
        if (l.from === n && !seen.has(l.to)) {
          if (l.to === z) return true;
          seen.add(l.to);
          todo.push(l.to);
        }
    return false;
  };
  for (const l of links) l.cycle = l.from === l.to || reaches(l.to, l.from);
  return { ids: [...nodes.keys()], nodes, links };
}

function layer(ids: string[], links: Link[]) {
  const at = (id: string) => ids.indexOf(id);
  const down = links.filter((l) => !l.cycle || at(l.from) < at(l.to));
  const depth = new Map(ids.map((id) => [id, 0]));
  for (let i = 0; i < ids.length; i += 1) for (const l of down) depth.set(l.to, Math.max(depth.get(l.to) ?? 0, (depth.get(l.from) ?? 0) + 1));
  const rows = Array.from({ length: Math.max(0, ...depth.values()) + 1 }, (_, i) => ids.filter((id) => depth.get(id) === i));
  const pos = (id: string) => {
    const row = rows[depth.get(id) ?? 0] ?? [];
    return row.indexOf(id) - (row.length - 1) / 2;
  };
  for (let pass = 0; pass < 4; pass += 1) {
    const up = pass % 2 === 1;
    const order = rows.map((_, i) => i).filter((i) => (up ? i < rows.length - 1 : i > 0));
    for (const i of up ? order.reverse() : order) {
      const row = rows[i] ?? [];
      const key = (id: string) => {
        const near = down.filter((l) => (up ? l.from === id : l.to === id)).map((l) => pos(up ? l.to : l.from));
        return near.length ? near.reduce((s, x) => s + x, 0) / near.length : pos(id);
      };
      const keyed = row.map((id, n) => ({ id, n, k: key(id) }));
      keyed.sort((a, z) => a.k - z.k || a.n - z.n);
      rows[i] = keyed.map((x) => x.id);
    }
  }
  return { rows, depth };
}

const d = (pts: Pt[]) => `M${pts.map((p) => p.join(" ")).join("L")}`;
const curve = (s: Pt, c1: Pt, c2: Pt, e: Pt) => `M${s.join(" ")}C${[c1, c2, e].map((p) => p.join(" ")).join(" ")}`;
const head = (tip: Pt, back: Pt, cls: string) => {
  const a = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
  return { d: d([-0.45, 0, 0.45].map((t): Pt => (t ? [tip[0] - 8 * Math.cos(a + t), tip[1] - 8 * Math.sin(a + t)] : tip))), cls };
};

function plan(g: ReturnType<typeof read>, b: Blk, m: Metrics): Plan {
  const { rows, depth } = layer(g.ids, g.links);
  const span = (n: number) => n * m.width + Math.max(0, n - 1) * m.gap;
  const width = Math.max(0, ...rows.map((r) => span(r.length))) + 2 * m.gutter;
  const box = new Map<string, Place["at"]>();
  rows.forEach((row, i) =>
    row.forEach((id, n) => {
      const x = (width - span(row.length)) / 2 + n * (m.width + m.gap), y = TOP + i * (m.height + m.rowGap);
      box.set(id, { x, y, w: m.width, h: m.height, mx: x + m.width / 2, my: y + m.height / 2 });
    }),
  );
  const looped = new Set(g.links.filter((l) => l.cycle).flatMap((l) => [l.from, l.to]));
  const paths: Plan["paths"] = [];
  for (const l of g.links) {
    const f = box.get(l.from), t = box.get(l.to);
    if (!f || !t) continue;
    const cls = l.cycle ? "dge bad" : "dge";
    const fx = f.mx, tx = t.mx, below = (depth.get(l.to) ?? 0) > (depth.get(l.from) ?? 0);
    let pts: [Pt, Pt, Pt, Pt];
    if (l.from === l.to) {
      const r = f.x + f.w;
      pts = [[r, f.my - 8], [r + LOOP, f.my - 8], [r + LOOP, f.my + 8], [r, f.my + 8]];
    } else if (below) {
      const mid = (f.y + f.h + t.y) / 2;
      pts = [[fx, f.y + f.h], [fx, mid], [tx, mid], [tx, t.y]];
    } else {
      const sx = fx + f.w / 4, ex = tx + t.w / 4, same = depth.get(l.to) === depth.get(l.from), ey = same ? t.y : t.y + t.h;
      pts = [[sx, f.y], [sx, f.y - LIFT], [ex, same ? ey - LIFT : ey + LIFT], [ex, ey]];
    }
    paths.push({ d: curve(...pts), cls }, head(pts[3], pts[2], cls === "dge" ? "dgh" : "dgh bad"));
  }
  const places = g.ids.map((id): Place => {
    const n = g.nodes.get(id) ?? {}, look = n["look"], chips = words(n["chips"]);
    const name = String(n["label"] ?? id), ghost = look === "ghost", dim = look === "dim", cyc = looped.has(id);
    const cls = `dgn ${String(n["state"] ?? "idle")}${ghost ? " ghost" : ""}${dim ? " dim" : ""}${cyc ? " cyc" : ""}${b["selected"] === id ? " picked" : ""}`;
    const aria = [name, ...chips, ...(ghost ? ["outside the filter"] : []), ...(dim ? ["done"] : []), ...(cyc ? ["in a cycle"] : [])].join(", ");
    const at = box.get(id) ?? { x: 0, y: 0, w: 0, h: 0, mx: 0, my: 0 };
    return { id, cls, at, name, title: name, aria, tap: n["tap"], timer: null, count: null, chips };
  });
  const height = TOP + rows.length * (m.height + m.rowGap) - m.rowGap + 12;
  return { cls: m.cls, width, height, dot: null, flag: looped.size ? "Cycle" : null, paths, places };
}

/// A layered diagram's wide and phone plans; none when it has no node.
export function layers(b: Blk): Plan[] {
  const g = read(b);
  return g.ids.length ? [WIDE, PHONE].map((m) => plan(g, b, m)) : [];
}
