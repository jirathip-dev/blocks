import type { SignatureField } from "../../gen/types.ts";
import { signing } from "../../sign/index.ts";
import { el } from "../dom.ts";
import { type FieldView, word } from "./_view.ts";

export const signature: FieldView<SignatureField> = {
  row: " up",
  group: () => true,
  draw(x, c) {
    const box = el("div", "fu sig");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", x.label ?? x.name);
    box.dataset["field"] = x.name;
    const changed = (ids: string[], _: unknown, commit: boolean) => {
      if (commit) c.set?.(ids);
      box.dispatchEvent(new CustomEvent("field", { bubbles: true, detail: { name: x.name, value: ids } }));
    };
    const f = signing(box, x, { w: (k) => word(c, k), file: c.file, about: { screen: c.screen, block: c.block, field: x.name }, changed });
    return { el: box, sent: f.sent, busy: f.busy };
  },
};
