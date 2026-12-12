import { board as rules, type CardMove, cardBlocks, cards, laneEmpty, lanes } from "./core/kind/section.ts";
import type { Gesture, Section } from "./gen/types.ts";
import { type Driven, gestured, held } from "./gesture.ts";

const moved = (v: unknown): v is CardMove => typeof v === "object" && v !== null && "lane" in v && typeof v.lane === "string";

/// One lane as a board draws it: its id, header, empty line and the blocks of the cards it holds, a card whose move is out drawn where it goes.
export type Lane = { id: string; header: string; empty: string; list: string | null; cards: unknown[] };

/// A board's lanes to draw: each lane's header, count source and cards.
export function laid(b: Section, c: Pick<Driven, "held">): Lane[] {
  const all = lanes(b);
  const blocks = new Map(all.flatMap(cardBlocks).map((y): [string, unknown] => [String(y.id), y]));
  const at = new Map<string, string>();
  for (const l of all)
    for (const k of cards(l)) {
      const m = held(c, { block: b, rules, grab: k.id, item: k.id });
      at.set(k.id, moved(m) ? m.lane : l.id);
    }
  return all.map((l) => ({
    id: l.id,
    header: l.header ?? l.id,
    empty: laneEmpty(l),
    list: l.blocks.flatMap((k) => (k.type === "list" && typeof k.id === "string" ? [k.id] : []))[0] ?? null,
    cards: all.flatMap(cards).flatMap((k) => (at.get(k.id) === l.id ? [blocks.get(k.id)] : [])),
  }));
}

/// The words a lane's count says.
export function secClass(b: Section): string {
  if (b.move) return "sec board";
  return b.columns ? "sec cl" : "sec";
}

export const counted = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

/// Puts a move handle on each card drawn in `row`'s `.lane`s: a drag over another lane, its arrow keys and its named actions send the board's move; returns what takes them off.
export function handles(row: HTMLElement, b: Section, g: Gesture, c: Driven): () => void {
  const boxes = Array.from(row.querySelectorAll<HTMLElement>(".lane"));
  const added: HTMLElement[] = [];
  let [dx, dy] = [0, 0];
  for (const e of row.querySelectorAll<HTMLElement>(".lc > [data-id]")) {
    const id = e.dataset["id"] ?? "";
    if (!rules.word(b, id)) continue;
    const title = lanes(b).flatMap(cards).find((k) => k.id === id)?.title ?? id;
    const hd = Object.assign(document.createElement("button"), { className: "b-hd", type: "button", textContent: "⠿" });
    hd.setAttribute("aria-label", `Move ${title}`);
    hd.dataset["act"] = g.action;
    e.classList.add("bc");
    e.append(hd);
    const from = boxes.findIndex((x) => x.contains(e));
    const show = (m: CardMove | null) => {
      boxes.forEach((x) => x.toggleAttribute("data-drop", m !== null && x.dataset["lane"] === m.lane && !x.contains(e)));
      e.style.transform = m ? `translate(${dx}px, ${dy}px)` : "";
    };
    const reach = (x: number, y: number, x0: number, y0: number) => {
      [dx, dy] = [x, y];
      const over = boxes.findIndex((l) => {
        const r = l.getBoundingClientRect();
        return x0 + x >= r.left && x0 + x <= r.right && y0 + y >= r.top && y0 + y <= r.bottom;
      });
      return over < 0 ? 0 : over - from;
    };
    gestured(hd, c, { block: b, gesture: g, rules, grab: id, item: id, reach, show });
    for (let n: Element | null = hd; n; n = n.nextElementSibling) if (n instanceof HTMLElement) added.push(n);
  }
  return () => added.forEach((n) => n.remove());
}

