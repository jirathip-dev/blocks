import { createElement, type ReactNode } from "react";

export type Attrs = Record<string, unknown> & { className?: string | undefined };

/// An element as the HTML renderer's `h` writes one: a tag, its classes after `attrs`' own, then its children.
export const h = (tag: string, cls: string, attrs: Attrs | null, ...kids: ReactNode[]) =>
  createElement(tag, { ...attrs, className: [attrs?.className, cls].filter(Boolean).join(" ") || undefined }, ...kids);

const isStyle = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/// Attributes with extra inline `style` entries merged onto any existing style object.
export const styled = (attrs: Attrs, add: Record<string, string | number> | undefined): Attrs =>
  add ? { ...attrs, style: { ...(isStyle(attrs["style"]) ? attrs["style"] : undefined), ...add } } : attrs;
