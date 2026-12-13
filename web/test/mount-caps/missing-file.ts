import { mount } from "../../src/shell.ts";

const root = document.createElement("div");
const url = (source: string, path: string) => `/${source}${path}`;

const fileLayout = {
  format: 1,
  capabilities: ["file"],
  root: {
    type: "nav",
    id: "root",
    place: { compact: "inline", wide: "inline" },
    transition: "none",
  },
} as const;

mount({ root, layout: fileLayout, url });
