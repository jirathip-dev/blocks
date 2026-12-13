import type { OnFile } from "../core/field/files.ts";
import type { LayoutCapability, LayoutPlace, LayoutTransition } from "../gen/layout.ts";
import type { OnMic } from "../render/ctx.ts";

export type { LayoutCapability };

/// A layout node as the server's checked `layout.json` writes it; `P` is its place, per size class or resolved.
export type Placed<P> = {
  type: string;
  id: string;
  source?: string;
  path?: string;
  label?: string;
  place: P;
  transition: LayoutTransition;
  config?: Record<string, unknown>;
  slots?: Record<string, readonly Placed<P>[]>;
};
/// The checked `layout.json`: a `nav` root placed per size class, and the capabilities its screens require.
export type Layout<C extends readonly LayoutCapability[] = readonly LayoutCapability[]> = {
  format: number;
  theme?: string;
  capabilities?: C;
  root: Placed<{ compact: LayoutPlace; wide: LayoutPlace }>;
};
/// The tree with one place per node, which is all the shell reads.
export type Resolved = Omit<Placed<LayoutPlace>, "slots"> & { slots?: Record<string, Resolved[]> };

type CapOf<C> = Exclude<C, undefined> extends readonly (infer K extends LayoutCapability)[]
  ? number extends Exclude<C, undefined>["length"]
    ? LayoutCapability extends K
      ? never
      : K
    : K
  : never;

/// Literal capability names declared by a `Layout` type when narrowed with `as const` or a tuple type.
export type DeclaredOf<L extends Layout> = L extends { readonly capabilities?: infer C } ? ([C] extends [undefined] ? never : CapOf<C>) : never;

/// Capability callbacks required by a layout's declared capabilities `D`.
export type CapabilityHandlers<D extends LayoutCapability> = ("file" extends D ? { file: OnFile } : { file?: OnFile }) &
  ("mic" extends D ? { mic: OnMic } : { mic?: OnMic });

export const ALWAYS: LayoutPlace[] = ["cards", "column", "panel", "inline"];
export const SHEET: LayoutPlace[] = ["menu", "sheet", "push"];

function isCapability(v: unknown): v is LayoutCapability {
  return v === "file" || v === "mic";
}

/// Validates and reads a layout's optional `capabilities` list; throws on non-list, unknown or duplicate entries.
export function capabilities(raw: unknown): LayoutCapability[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error("blocks: layout capabilities must be a list");
  const out: LayoutCapability[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || !isCapability(item)) throw new Error(`blocks: unknown layout capability "${String(item)}"`);
    if (out.includes(item)) throw new Error(`blocks: duplicate layout capability "${item}"`);
    out.push(item);
  }
  return out;
}

/// Checks that every capability declared in `layout` has its matching handler in `handlers`.
export function requireCapabilities(handlers: { file?: OnFile; mic?: OnMic }, layout: Layout) {
  for (const cap of capabilities(layout.capabilities)) {
    if (cap === "file" && !handlers.file) throw new Error('blocks: layout declares capability "file" but mount() was not given file');
    if (cap === "mic" && !handlers.mic) throw new Error('blocks: layout declares capability "mic" but mount() was not given mic');
  }
}

/// The tree for one size class: each node keeps the place the file gave that size.
export function resolved(n: Layout["root"], wide: boolean): Resolved {
  const { slots, ...rest } = n;
  return { ...rest, place: wide ? n.place.wide : n.place.compact, ...(slots && { slots: Object.fromEntries(Object.entries(slots).map(([k, v]) => [k, v.map((x) => resolved(x, wide))])) }) };
}

export const walk = (n: Resolved): Resolved[] => Object.values(n.slots ?? {}).flatMap((ns) => ns.flatMap((x) => [x, ...walk(x)]));
export const isScreen = (n: Resolved): n is Resolved & { source: string; path: string } => n.type === "screen" && !!n.source && !!n.path;
