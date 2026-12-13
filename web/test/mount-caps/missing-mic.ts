import { mount, type OnFile } from "../../src/shell.ts";

const root = document.createElement("div");
const url = (source: string, path: string) => `/${source}${path}`;
const file: OnFile = async () => ({ id: "f1" });

const bothLayout = {
  format: 1,
  capabilities: ["file", "mic"],
  root: {
    type: "nav",
    id: "root",
    place: { compact: "inline", wide: "inline" },
    transition: "none",
  },
} as const;

mount({ root, layout: bothLayout, url, file });
