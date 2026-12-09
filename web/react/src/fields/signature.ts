import { createElement, useRef } from "react";
import type { Field } from "../../../src/core/index.ts";
import { signing } from "../../../src/sign/index.ts";
import { h } from "../h.ts";
import { type FieldCx, type FieldView, word } from "./_view.ts";

type SignatureField = Extract<Field, { type: "signature" }>;

function Signature({ x, c, attrs }: { x: SignatureField; c: FieldCx; attrs: Record<string, unknown> }) {
  const made = useRef(false);
  const mount = (box: HTMLDivElement | null) => {
    if (!box || made.current) return;
    made.current = true;
    signing(box, x, { w: (k) => word(c, k), file: c.file, about: { screen: c.screen, block: c.block, field: x.name }, changed: (sent, busy) => c.hold(sent, busy) });
  };
  return h("div", "fu sig", { ref: mount, role: "group", "data-field": x.name, "aria-label": x.label ?? x.name, "aria-invalid": attrs["aria-invalid"] });
}

export const signature: FieldView<SignatureField> = {
  row: " up",
  group: () => true,
  waits: true,
  draw: (x, c, attrs) => createElement(Signature, { x, c, attrs }),
  sent: (x) => (x.file ? [x.file.id] : []),
};
