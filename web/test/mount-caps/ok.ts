import { type Layout, type MountFor, mount, type OnFile, type OnMic } from "../../src/shell.ts";

const root = document.createElement("div");
const url = (source: string, path: string) => `/${source}${path}`;
const file: OnFile = async () => ({ id: "f1" });
const mic: OnMic = () => {};

const fileLayout = {
  format: 1,
  capabilities: ["file"],
  root: {
    type: "nav",
    id: "root",
    place: { compact: "inline", wide: "inline" },
    transition: "none",
    slots: {
      main: [{ type: "screen", id: "home", source: "api", path: "/home", place: { compact: "strip", wide: "strip" }, transition: "none" }],
    },
  },
} as const;

const bothLayout = {
  format: 1,
  capabilities: ["file", "mic"],
  root: fileLayout.root,
} as const;

const plainLayout = {
  format: 1,
  root: fileLayout.root,
} as const;

const dynamicLayout: Layout = fileLayout;

export const checkFileOptions: MountFor<typeof fileLayout> = { root, layout: fileLayout, url, file };

export function validMounts() {
  mount({ root, layout: fileLayout, url, file });
  mount({ root, layout: bothLayout, url, file, mic });
  mount({ root, layout: plainLayout, url });
  mount({ root, layout: dynamicLayout, url });
  mount({
    root,
    layout: {
      format: 1,
      capabilities: ["file"],
      root: {
        type: "nav",
        id: "root",
        place: { compact: "inline", wide: "inline" },
        transition: "none",
      },
    },
    url,
    file,
  });
}
