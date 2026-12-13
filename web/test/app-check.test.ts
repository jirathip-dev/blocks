import { ok, strictEqual } from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const driver = join(root, "crates/blocks-cli/templates/app/driver.mjs");
const dist = (name) => readFileSync(join(root, "web/dist", name));

const ASSETS = {
  "/blocks.js": { type: "text/javascript; charset=utf-8", body: dist("blocks.js") },
  "/import.js": { type: "text/javascript; charset=utf-8", body: dist("import.js") },
  "/blocks.css": { type: "text/css; charset=utf-8", body: dist("blocks.css") },
};

const NAV_SCREEN = (links) => ({
  type: "screen",
  id: "nav-screen",
  blocks: [
    {
      type: "nav",
      id: "side",
      groups: [{ links }],
    },
  ],
});

const HEALTHY_SCREENS = {
  "/screens/nav": NAV_SCREEN([
    { label: "Inbox", icon: "inbox", href: "#inbox" },
    { label: "Uploads", icon: "upload", href: "#uploads" },
    { label: "Dialog", icon: "layers", href: "#dialog" },
  ]),
  "/screens/inbox": {
    type: "screen",
    id: "inbox",
    title: "Inbox",
    blocks: [
      {
        type: "list",
        id: "items",
        rows: [
          { type: "row", id: "r1", title: "First item", tap: { sheet: "/screens/detail/1" } },
          { type: "row", id: "r2", title: "Open subscreen", tap: { open: "/screens/inbox/sub" } },
        ],
      },
    ],
  },
  "/screens/inbox/sub": {
    type: "screen",
    id: "inbox-sub",
    title: "Subscreen",
    blocks: [{ type: "text", id: "sub-t", markdown: "Subscreen content" }],
  },
  "/screens/detail/1": {
    type: "sheet",
    id: "det-1",
    title: "Item detail",
    blocks: [{ type: "text", id: "det-t", markdown: "Details for first item." }],
  },
  "/screens/uploads": {
    type: "screen",
    id: "uploads",
    title: "Uploads",
    blocks: [
      { type: "composer", id: "msg", action: "send", placeholder: "Write message" },
      {
        type: "form",
        id: "up-form",
        action: "save",
        submit: "Save",
        fields: [{ type: "upload", name: "doc", label: "Document" }],
      },
      {
        type: "import",
        id: "imp",
        title: "Import rows",
        read: "read",
        action: "commit",
        columns: [{ key: "name", label: "Name", required: true }],
      },
    ],
  },
  "/screens/dialog": {
    type: "screen",
    id: "dlg-screen",
    title: "Dialog",
    blocks: [
      { type: "text", id: "bg", markdown: "Page behind dialog" },
      {
        type: "modal",
        id: "ok-modal",
        title: "Healthy dialog",
        message: "Visible modal body",
        blocks: [{ type: "text", id: "m-txt", markdown: "Modal body paragraph." }],
      },
    ],
  },
};

function layout(mains) {
  return {
    format: 1,
    root: {
      type: "nav",
      id: "app",
      place: { compact: "inline", wide: "inline" },
      transition: "none",
      config: { home: mains[0].id },
      slots: {
        side: [
          {
            type: "screen",
            id: "nav",
            place: { compact: "inline", wide: "panel" },
            transition: "none",
            source: "api",
            path: "/screens/nav",
          },
        ],
        main: mains.map((m) => ({
          type: "screen",
          id: m.id,
          place: { compact: "strip", wide: "panel" },
          transition: "none",
          source: "api",
          path: m.path,
        })),
        detail: [
          {
            type: "screen",
            id: "detail",
            place: { compact: "push", wide: "panel" },
            transition: "none",
            source: "api",
            path: "/screens/detail",
          },
        ],
      },
    },
  };
}

function appHtml({ appLayout, wireFile = true, extraCss = "", bootJs = "" }) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="/blocks.css">
  <style>${extraCss}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    import { mount } from "/blocks.js";
    const api = {
      open(path, on) {
        fetch(path).then(async (r) => {
          if (!r.ok) return;
          const data = await r.json();
          on(data);
        });
      },
      close() {},
      async act() { return {}; },
    };
    mount({
      root: document.getElementById("root"),
      layout: ${JSON.stringify(appLayout)},
      sources: { api },
      ${wireFile ? 'file: async (f) => ({ id: "up-1", name: f.name }),' : ""}
    });
    ${bootJs}
  </script>
</body>
</html>`;
}

const SCENARIOS = {
  healthy: {
    html: appHtml({
      appLayout: layout([
        { id: "inbox", path: "/screens/inbox" },
        { id: "uploads", path: "/screens/uploads" },
        { id: "dialog", path: "/screens/dialog" },
      ]),
    }),
    screens: HEALTHY_SCREENS,
  },
  array: {
    html: appHtml({
      appLayout: layout([
        { id: "inbox", path: "/screens/inbox" },
        { id: "bad", path: "/screens/bad-array" },
      ]),
    }),
    screens: {
      ...HEALTHY_SCREENS,
      "/screens/nav": NAV_SCREEN([
        { label: "Inbox", icon: "inbox", href: "#inbox" },
        { label: "Broken", icon: "alert-triangle", href: "#bad" },
      ]),
      "/screens/bad-array": [{ id: 1, name: "raw-array" }],
    },
  },
  blankMain: {
    html: appHtml({
      appLayout: layout([{ id: "empty", path: "/screens/empty" }]),
    }),
    screens: {
      "/screens/nav": NAV_SCREEN([{ label: "Empty", icon: "inbox", href: "#empty" }]),
      "/screens/empty": { type: "screen", id: "empty", blocks: [] },
    },
  },
  emptyDetail: {
    html: appHtml({
      appLayout: layout([{ id: "inbox", path: "/screens/inbox" }]),
    }),
    screens: {
      "/screens/nav": NAV_SCREEN([{ label: "Inbox", icon: "inbox", href: "#inbox" }]),
      "/screens/inbox": {
        type: "screen",
        id: "inbox",
        title: "Inbox",
        blocks: [
          {
            type: "list",
            id: "items",
            rows: [{ type: "row", id: "r1", title: "Empty detail", tap: { sheet: "/screens/detail/empty" } }],
          },
        ],
      },
      "/screens/detail/empty": { type: "screen", id: "empty-det", blocks: [] },
    },
  },
  collapsedModal: {
    html: appHtml({
      appLayout: layout([{ id: "dialog", path: "/screens/dialog" }]),
      extraCss: "dialog.md .mdb { height: 0 !important; max-height: 0 !important; padding: 0 !important; overflow: hidden !important; }",
    }),
    screens: {
      "/screens/nav": NAV_SCREEN([{ label: "Dialog", icon: "layers", href: "#dialog" }]),
      "/screens/dialog": HEALTHY_SCREENS["/screens/dialog"],
    },
  },
  http404: {
    html: appHtml({
      appLayout: layout([
        { id: "inbox", path: "/screens/inbox" },
        { id: "missing", path: "/screens/does-not-exist" },
      ]),
    }),
    screens: {
      ...HEALTHY_SCREENS,
      "/screens/nav": NAV_SCREEN([
        { label: "Inbox", icon: "inbox", href: "#inbox" },
        { label: "Missing", icon: "alert-triangle", href: "#missing" },
      ]),
    },
  },
  unwiredUploads: {
    html: appHtml({
      appLayout: layout([{ id: "uploads", path: "/screens/uploads" }]),
      wireFile: false,
    }),
    screens: {
      "/screens/nav": NAV_SCREEN([{ label: "Uploads", icon: "upload", href: "#uploads" }]),
      "/screens/uploads": HEALTHY_SCREENS["/screens/uploads"],
    },
  },
};

let server;
let baseUrl = "";
const scratch = mkdtempSync(join(tmpdir(), "blocks-app-check-"));

before(async () => {
  server = createServer((req, res) => {
    const u = new URL(req.url ?? "/", "http://127.0.0.1");
    if (ASSETS[u.pathname]) {
      const a = ASSETS[u.pathname];
      res.writeHead(200, { "content-type": a.type });
      res.end(a.body);
      return;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    const key = parts[0];
    const scenario = key && SCENARIOS[key];
    if (!scenario) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    if (parts.length === 1) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(scenario.html.replaceAll('"/screens/', `"/${key}/screens/`));
      return;
    }
    const screenPath = "/" + parts.slice(1).join("/");
    if (Object.prototype.hasOwnProperty.call(scenario.screens, screenPath)) {
      const payload = JSON.stringify(scenario.screens[screenPath]).replaceAll('"/screens/', `"/${key}/screens/`);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(payload);
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(scratch, { recursive: true, force: true });
});

function crawl(scenario, opts = {}) {
  const cfg = {
    url: `${baseUrl}/${scenario}`,
    max_routes: opts.max_routes ?? 20,
    skip: opts.skip ?? [],
    shots: opts.shots ?? null,
    extra_dirs: [join(root, "web")],
  };
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--no-warnings", driver, JSON.stringify(cfg)], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      try {
        strictEqual(code, 0, `driver stderr: ${stderr}`);
        resolve(JSON.parse(stdout));
      } catch (e) {
        reject(e);
      }
    });
  });
}

function allFindings(out) {
  return out.viewports.flatMap((vp) => vp.routes.flatMap((r) => r.findings));
}

test("healthy mounted Blocks app passes cleanly in webkit at 1440x900 and 390x844 and captures shots", async () => {
  const shotsDir = join(scratch, "healthy-shots");
  const out = await crawl("healthy", { shots: shotsDir });
  strictEqual(out.viewports.length, 2);
  strictEqual(out.viewports[0].size, "1440x900");
  strictEqual(out.viewports[1].size, "390x844");
  const findings = allFindings(out);
  strictEqual(findings.length, 0, JSON.stringify(findings, null, 2));
  for (const vp of out.viewports) {
    ok(vp.routes.length >= 4, `${vp.name} visited ${vp.routes.length} routes`);
    for (const r of vp.routes) {
      ok(r.shot && existsSync(r.shot), `missing shot for ${vp.name} ${r.route}`);
    }
  }
  ok(out.screens.length >= 4, `captured ${out.screens.length} screens`);
});

test("catches non-Screen array payload via invalid-screen, console-error, and pane-error", async () => {
  const findings = allFindings(await crawl("array"));
  const rules = new Set(findings.map((f) => f.rule));
  ok(rules.has("app/invalid-screen"), JSON.stringify(findings));
  ok(rules.has("app/console-error"), JSON.stringify(findings));
  ok(rules.has("app/pane-error"), JSON.stringify(findings));
});

test("catches blank .b-main screen", async () => {
  const findings = allFindings(await crawl("blankMain"));
  ok(findings.some((f) => f.rule === "app/blank-main"), JSON.stringify(findings));
});

test("catches empty .b-detail on both desktop panel and phone push", async () => {
  const findings = allFindings(await crawl("emptyDetail"));
  const detailFindings = findings.filter((f) => f.rule === "app/empty-detail");
  ok(detailFindings.some((f) => f.viewport === "1440x900"), JSON.stringify(findings));
  ok(detailFindings.some((f) => f.viewport === "390x844"), JSON.stringify(findings));
});

test("catches collapsed dialog.md .mdb (<= 40px)", async () => {
  const findings = allFindings(await crawl("collapsedModal"));
  ok(findings.some((f) => f.rule === "app/collapsed-modal"), JSON.stringify(findings));
});

test("catches 4xx screen fetch on missing route", async () => {
  const findings = allFindings(await crawl("http404"));
  ok(findings.some((f) => f.rule === "app/http-error" && f.message.includes("404")), JSON.stringify(findings));
});

test("catches unwired Composer, UploadField, and Import when mount({ file }) is omitted", async () => {
  const findings = allFindings(await crawl("unwiredUploads"));
  const unwired = findings.filter((f) => f.rule === "app/unwired-upload");
  ok(unwired.some((f) => f.at.startsWith("composer")), JSON.stringify(unwired));
  ok(unwired.some((f) => f.at.startsWith("upload")), JSON.stringify(unwired));
  ok(unwired.some((f) => f.at.startsWith("import")), JSON.stringify(unwired));
  ok(findings.some((f) => f.rule === "app/console-error" && f.message.includes("[blocks]")), JSON.stringify(findings));
});

test("respects --skip and --max-routes", async () => {
  const out = await crawl("healthy", { skip: ["#dialog", "uploads"], max_routes: 2 });
  for (const vp of out.viewports) {
    ok(vp.routes.length <= 2, `${vp.name} visited ${vp.routes.length}`);
    ok(vp.routes.every((r) => !r.route.includes("dialog") && !r.route.includes("uploads")), JSON.stringify(vp.routes));
  }
});
