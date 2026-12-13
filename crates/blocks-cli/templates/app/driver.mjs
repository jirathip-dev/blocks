import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const VIEWPORTS = [
  { name: "desktop", size: "1440x900", width: 1440, height: 900 },
  { name: "phone", size: "390x844", width: 390, height: 844 },
];

const FIX = {
  "app/console-error": "Fix the runtime or wiring error logged to console.error.",
  "app/page-error": "Fix the uncaught exception thrown in the page.",
  "app/http-error": "Fix the failing endpoint or broken screen/asset URL so it returns 2xx.",
  "app/invalid-screen": "Return a valid Screen (or Sheet/Modal in a detail slot) JSON object from this endpoint.",
  "app/pane-error": "Fix the pane endpoint so it returns a valid Screen instead of triggering a shell pane error.",
  "app/blank-main": "Render visible content or blocks in .b-main with non-zero height.",
  "app/empty-detail": "Return non-empty content for the detail target so .b-detail__body renders visible blocks.",
  "app/collapsed-modal": "Fix modal layout/CSS so open dialog.md .mdb renders taller than 40px when it has content.",
  "app/unwired-upload": "Pass a `file` callback to `mount({ ..., file })` or mark an explicit opt-out attribute.",
  "app/duplicate-chrome": "Render only one sidebar nav (.sd) at a time; remove duplicate navigation chrome from the screen.",
};

function loadPlaywright(extraDirs) {
  const cwd = process.cwd();
  const baseReq = createRequire(join(cwd, "package.json"));
  const envPath = process.env.BLOCKS_PLAYWRIGHT;
  if (envPath) {
    try {
      return baseReq(resolve(envPath));
    } catch {
      const r = createRequire(join(resolve(envPath), "package.json"));
      return r(".");
    }
  }
  try {
    return baseReq("playwright");
  } catch {}
  const subdirs = [
    "node_modules/playwright",
    "web/node_modules/playwright",
    "app/node_modules/playwright",
    "ui/node_modules/playwright",
    "client/node_modules/playwright",
    "frontend/node_modules/playwright",
  ];
  const roots = new Set();
  for (const start of [cwd, ...(extraDirs ?? [])]) {
    let cur = resolve(start);
    for (let i = 0; i < 6; i++) {
      roots.add(cur);
      const next = dirname(cur);
      if (next === cur) break;
      cur = next;
    }
  }
  for (const root of roots) {
    for (const sub of subdirs) {
      const cand = join(root, sub);
      if (existsSync(join(cand, "package.json"))) {
        try {
          return createRequire(join(cand, "package.json"))(".");
        } catch {}
      }
    }
  }
  throw new Error(
    "Playwright is not installed or could not be found (checked node_modules/playwright and web/node_modules/playwright; set BLOCKS_PLAYWRIGHT or NODE_PATH)",
  );
}

function shapeOf(raw) {
  if (raw === null) return "null";
  if (Array.isArray(raw)) return `array(length=${raw.length})`;
  if (typeof raw !== "object") return typeof raw;
  if (typeof raw.type === "string" && raw.type) return `object(type="${raw.type}")`;
  return `object(keys=[${Object.keys(raw).slice(0, 5).join(",")}])`;
}

function isScreenLike(raw) {
  return (
    raw !== null &&
    typeof raw === "object" &&
    !Array.isArray(raw) &&
    (raw.type === "screen" || raw.type === "modal" || raw.type === "sheet")
  );
}

function extractTaps(node, out) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) extractTaps(item, out);
    return;
  }
  const tap = node.tap;
  if (tap && typeof tap === "object" && (typeof tap.sheet === "string" || typeof tap.open === "string")) {
    const id = typeof node.id === "string" ? node.id : "";
    const kind = typeof tap.sheet === "string" ? "sheet" : "open";
    const target = typeof tap.sheet === "string" ? tap.sheet : tap.open;
    if (id || target) out.push({ id, kind, target });
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === "object") extractTaps(val, out);
  }
}

function extractLayoutNodes(node, out) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) extractLayoutNodes(item, out);
    return;
  }
  if (node.slots && typeof node.slots === "object") {
    for (const key of ["main", "strip"]) {
      if (Array.isArray(node.slots[key])) {
        for (const child of node.slots[key]) {
          if (child && typeof child.id === "string" && child.place !== "hidden") out.add(`#${child.id}`);
        }
      }
    }
    for (const list of Object.values(node.slots)) extractLayoutNodes(list, out);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if (child && typeof child.id === "string" && child.place === "strip") out.add(`#${child.id}`);
      extractLayoutNodes(child, out);
    }
  }
}

function slugify(text) {
  const clean = text.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
  return clean.slice(0, 64) || "root";
}

function shouldSkip(target, patterns) {
  return patterns.some((p) => p && target.includes(p));
}

function routeLabel(rawUrl, baseUrl) {
  try {
    const u = new URL(rawUrl, baseUrl);
    const tail = `${u.pathname === "/" ? "" : u.pathname}${u.search}${u.hash}`;
    return tail || "/";
  } catch {
    return rawUrl || "/";
  }
}

function normalizeUrl(rawUrl, baseUrl) {
  try {
    const u = new URL(rawUrl, baseUrl);
    if (u.origin !== baseUrl.origin) return null;
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function makeFinding(rule, viewport, route, at, message) {
  return {
    rule,
    severity: "error",
    viewport,
    route,
    at,
    message,
    fix: FIX[rule] ?? "Fix the reported issue.",
  };
}

async function settle(page, tracker) {
  const deadline = Date.now() + 4000;
  let quietSince = 0;
  while (Date.now() < deadline) {
    if (tracker.inflight.size === 0) {
      if (!quietSince) quietSince = Date.now();
      if (Date.now() - quietSince >= 120) break;
    } else {
      quietSince = 0;
    }
    await new Promise((r) => setTimeout(r, 30));
  }
  if (tracker.pendingReads.length) {
    await Promise.allSettled(tracker.pendingReads.splice(0));
  }
  await page
    .evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
        ),
    )
    .catch(() => {});
  const hasPendingImport = await page
    .evaluate(() => {
      const ims = [...document.querySelectorAll("section.im")];
      return ims.some((el) => !el.querySelector(".imh"));
    })
    .catch(() => false);
  if (hasPendingImport) {
    await page
      .waitForFunction(
        () => [...document.querySelectorAll("section.im")].every((el) => el.querySelector(".imh")),
        { timeout: 2000 },
      )
      .catch(() => {});
    await page
      .evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(true))))
      .catch(() => {});
  }
  if (tracker.pendingReads.length) {
    await Promise.allSettled(tracker.pendingReads.splice(0));
  }
}

async function inspectDom(page, viewportSize, route) {
  const raw = await page.evaluate(() => {
    const out = [];
    const visible = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const hasContent = (root) => {
      const textLen = (root.textContent ?? "").trim().length;
      if (textLen > 0) return true;
      const els = root.querySelectorAll(
        "[data-block]:not([data-block='screen']), img, svg, canvas, input:not([type='hidden']), textarea, table, button",
      );
      return [...els].some((el) => visible(el));
    };

    for (const err of document.querySelectorAll(".b-pane-error")) {
      if (visible(err)) {
        out.push({
          rule: "app/pane-error",
          at: ".b-pane-error",
          message: (err.textContent ?? "").trim() || "Pane rendered an error banner",
        });
      }
    }

    const pushedSplit = document.querySelector(".b-split[data-detail='push']");
    if (!pushedSplit) {
      const main = document.querySelector(".b-main");
      if (main) {
        const rect = main.getBoundingClientRect();
        if (rect.height <= 0 || rect.width <= 0) {
          out.push({
            rule: "app/blank-main",
            at: ".b-main",
            message: `.b-main collapsed to ${Math.round(rect.width)}x${Math.round(rect.height)}px`,
          });
        } else {
          const activePane = main.querySelector(":scope > .b-pane:not([hidden])") ?? main;
          if (!hasContent(activePane)) {
            out.push({
              rule: "app/blank-main",
              at: ".b-main",
              message: ".b-main rendered blank with zero visible text and no rendered blocks",
            });
          }
        }
      } else if ((document.body.textContent ?? "").trim().length === 0 && !document.querySelector("[data-block]")) {
        out.push({
          rule: "app/blank-main",
          at: "body",
          message: "Page rendered blank with no .b-main and zero visible content",
        });
      }
    }

    for (const split of document.querySelectorAll(".b-split[data-detail='panel'], .b-split[data-detail='push']")) {
      const mode = split.getAttribute("data-detail") ?? "open";
      const body = split.querySelector(".b-detail__body");
      if (!body) {
        out.push({
          rule: "app/empty-detail",
          at: ".b-detail",
          message: `.b-detail open (data-detail="${mode}") without .b-detail__body`,
        });
        continue;
      }
      const rect = body.getBoundingClientRect();
      if (rect.height <= 0 || !hasContent(body)) {
        out.push({
          rule: "app/empty-detail",
          at: ".b-detail__body",
          message: `.b-detail open (data-detail="${mode}") with empty or collapsed .b-detail__body (${Math.round(rect.width)}x${Math.round(rect.height)}px)`,
        });
      }
    }

    for (const dlg of document.querySelectorAll("dialog.md[open]")) {
      const mdb = dlg.querySelector(".mdb");
      if (!mdb) continue;
      const bodyHasContent =
        mdb.querySelector(".mdm, [data-block], p, ul, ol, table, form, .form, .cmp, .fu, .im") !== null ||
        (mdb.textContent ?? "").trim().length > 0;
      if (!bodyHasContent) continue;
      const style = getComputedStyle(mdb);
      const box = style.display === "contents" ? (dlg.querySelector(".mdq-m") ?? mdb) : mdb;
      if (box.clientHeight <= 40) {
        const label = dlg.getAttribute("aria-label") || "dialog.md";
        out.push({
          rule: "app/collapsed-modal",
          at: `dialog.md[${label}]`,
          message: `Open dialog.md "${label}" .mdb collapsed to ${box.clientHeight}px (<= 40px)`,
        });
      }
    }

    const optedOut = (el) => el.closest("[data-blocks-no-upload], [data-allow-disabled-upload]") !== null;

    for (const cmp of document.querySelectorAll(".cmp")) {
      if (!visible(cmp) || optedOut(cmp)) continue;
      const attach = cmp.querySelector("button[aria-label='attach']");
      if (attach instanceof HTMLButtonElement && attach.disabled) {
        const id = cmp.getAttribute("data-id") || "";
        out.push({
          rule: "app/unwired-upload",
          at: id ? `composer#${id}` : "composer",
          message: "Composer attach button is disabled (missing mount({ file }) handler)",
        });
      }
    }

    for (const fu of document.querySelectorAll(".fu")) {
      if (!visible(fu) || optedOut(fu)) continue;
      const btns = [...fu.querySelectorAll(".fub button")].filter((b) => b instanceof HTMLButtonElement);
      if (btns.length > 0 && btns.every((b) => b.disabled && b.getAttribute("aria-busy") !== "true")) {
        const field = fu.getAttribute("data-field") || "";
        out.push({
          rule: "app/unwired-upload",
          at: field ? `upload#${field}` : "upload",
          message: `UploadField${field ? ` (${field})` : ""} file-pick button is disabled (missing mount({ file }) handler)`,
        });
      }
    }

    for (const im of document.querySelectorAll("section.im")) {
      if (!visible(im) || optedOut(im)) continue;
      const btn = im.querySelector(".imd button");
      if (btn instanceof HTMLButtonElement && btn.disabled && btn.getAttribute("aria-busy") !== "true") {
        const id = im.getAttribute("data-id") || "";
        out.push({
          rule: "app/unwired-upload",
          at: id ? `import#${id}` : "import",
          message: "Import file-pick button is disabled (missing mount({ file }) handler)",
        });
      }
    }

    const sidebars = [...document.querySelectorAll(".sd")].filter((el) => visible(el));
    if (sidebars.length > 1) {
      out.push({
        rule: "app/duplicate-chrome",
        at: ".sd",
        message: `Multiple visible sidebar navs (.sd) rendered simultaneously (${sidebars.length})`,
      });
    }

    return out;
  });
  return raw.map((f) => makeFinding(f.rule, viewportSize, route, f.at, f.message));
}

async function discoverNavTargets(page, baseUrl) {
  const raw = await page.evaluate(() => {
    const links = [];
    for (const a of document.querySelectorAll(".sd a.sdk[href], .sdtb a[href], nav.nav a[href], [data-block='nav'] a[href]")) {
      if (a.matches(".sdb, .brand") || a.closest(".b-trail")) continue;
      const href = a.getAttribute("href");
      if (href) links.push(href);
    }
    const tabs = [];
    const tabBtns = [...document.querySelectorAll(".b-tabs button.b-tab:not(.b-menu)")];
    tabBtns.forEach((b, index) => {
      const s = getComputedStyle(b);
      const r = b.getBoundingClientRect();
      if (s.display !== "none" && r.width > 0 && r.height > 0 && !b.classList.contains("on")) {
        tabs.push({ index, label: (b.textContent ?? "").trim() || `tab-${index}` });
      }
    });
    return { links, tabs };
  });
  const targets = [];
  for (const href of raw.links) {
    const normalized = normalizeUrl(href, baseUrl);
    if (normalized) targets.push({ kind: "url", url: normalized, label: routeLabel(normalized, baseUrl) });
  }
  for (const tab of raw.tabs) {
    targets.push({ kind: "tab", index: tab.index, label: `tab:${tab.label}` });
  }
  return targets;
}

async function discoverTapTargets(page, screenTaps) {
  const domTargets = await page.evaluate(() => {
    const main = document.querySelector(".b-main");
    if (!main) return [];
    const visible = (el) => {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const out = [];
    const seen = new Set();
    for (const el of main.querySelectorAll("[data-sheet]")) {
      if (!visible(el)) continue;
      const sheet = el.getAttribute("data-sheet") || "";
      const key = `sheet:${sheet}`;
      if (!sheet || seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: "sheet", selector: `.b-main [data-sheet="${CSS.escape(sheet)}"]`, nth: 0, label: sheet });
      if (out.length >= 5) break;
    }
    let opens = 0;
    const openSelector = ".b-main .tap:not([data-sheet]):not([data-action]):not(a)";
    const openEls = [...document.querySelectorAll(openSelector)];
    openEls.forEach((el, idx) => {
      if (opens >= 5 || !visible(el)) return;
      const id = el.getAttribute("data-id") || "";
      const txt = (el.textContent ?? "").trim().slice(0, 32);
      const key = id ? `open-id:${id}` : `open-txt:${txt || idx}`;
      if (seen.has(key)) return;
      seen.add(key);
      const selector = id ? `.b-main .tap[data-id="${CSS.escape(id)}"]` : openSelector;
      out.push({ kind: "open", selector, nth: id ? 0 : idx, label: id || txt || `tap-${idx}` });
      opens++;
    });
    return out;
  });
  const byKey = new Map();
  for (const t of domTargets) byKey.set(`${t.kind}:${t.label}`, t);
  for (const st of screenTaps) {
    if (!st.id) continue;
    const key = `${st.kind}:${st.target || st.id}`;
    if (byKey.has(key) || byKey.has(`${st.kind}:${st.id}`)) continue;
    byKey.set(key, {
      kind: st.kind,
      selector: `.b-main [data-id="${st.id.replace(/"/g, '\\"')}"]`,
      nth: 0,
      label: st.target || st.id,
    });
  }
  return [...byKey.values()].slice(0, 8);
}

async function restoreParent(page, parentUrl, tracker) {
  const closedDialog = await page
    .evaluate(() => {
      const dlg = document.querySelector("dialog.md[open]");
      if (!dlg) return false;
      const closeBtn = dlg.querySelector(".mdx");
      if (closeBtn instanceof HTMLElement) {
        closeBtn.click();
        return true;
      }
      if (dlg instanceof HTMLDialogElement) {
        dlg.close();
        return true;
      }
      return false;
    })
    .catch(() => false);
  if (closedDialog) {
    await settle(page, tracker);
    return;
  }
  const closedDetail = await page
    .evaluate(() => {
      const split = document.querySelector(".b-split[data-detail='panel'], .b-split[data-detail='push']");
      const back = split?.querySelector(".b-detail__head .b-back");
      if (back instanceof HTMLElement) {
        back.click();
        return true;
      }
      return false;
    })
    .catch(() => false);
  if (closedDetail) {
    await settle(page, tracker);
    return;
  }
  const wentBack = await page
    .evaluate(() => {
      const back = document.querySelector(".b-trail .b-back");
      if (back instanceof HTMLElement) {
        back.click();
        return true;
      }
      return false;
    })
    .catch(() => false);
  if (wentBack) {
    await settle(page, tracker);
    return;
  }
  if (page.url() !== parentUrl) {
    await page.goto(parentUrl, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => {});
    await settle(page, tracker);
  }
}

async function crawlViewport(browser, vp, config, baseUrl, fetchedScreens) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  const tracker = { inflight: new Set(), pendingReads: [] };
  const layoutRoutes = new Set();
  let activeRoute = routeLabel(config.url, baseUrl);
  let activeFindings = [];
  let activeScreenTaps = [];

  page.on("request", (req) => {
    const accept = (req.headers()["accept"] || "").toLowerCase();
    if (req.resourceType() === "eventsource" || accept.includes("text/event-stream")) return;
    tracker.inflight.add(req);
  });
  page.on("requestfinished", (req) => tracker.inflight.delete(req));
  page.on("requestfailed", (req) => tracker.inflight.delete(req));

  page.on("pageerror", (err) => {
    activeFindings.push(makeFinding("app/page-error", vp.size, activeRoute, "pageerror", err.message || String(err)));
  });
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.startsWith("Failed to load resource")) return;
    activeFindings.push(makeFinding("app/console-error", vp.size, activeRoute, "console.error", text));
    if (text.includes("[blocks]") && text.includes("without mount({ file })")) {
      activeFindings.push(makeFinding("app/unwired-upload", vp.size, activeRoute, "mount({ file })", text));
    }
  });
  page.on("response", (res) => {
    const status = res.status();
    const url = res.url();
    const method = res.request().method();
    const routeSnap = activeRoute;
    const findingsSnap = activeFindings;
    const tapsSnap = activeScreenTaps;
    let pathname = "";
    try {
      pathname = new URL(url).pathname;
    } catch {}
    if (status === 404 && pathname === "/favicon.ico") return;
    if (status >= 400) {
      findingsSnap.push(
        makeFinding("app/http-error", vp.size, routeSnap, url, `HTTP ${status} on ${method} ${url}`),
      );
      return;
    }
    const ct = (res.headers()["content-type"] || "").toLowerCase();
    if (status >= 200 && status < 300 && (ct.includes("application/json") || pathname.includes("/screens/"))) {
      const p = res
        .text()
        .then((txt) => {
          let body;
          try {
            body = JSON.parse(txt);
          } catch {
            if (pathname.includes("/screens/")) {
              findingsSnap.push(
                makeFinding("app/invalid-screen", vp.size, routeSnap, url, `Screen endpoint ${url} returned invalid JSON`),
              );
            }
            return;
          }
          if (pathname.includes("/screens/")) {
            if (!isScreenLike(body)) {
              findingsSnap.push(
                makeFinding(
                  "app/invalid-screen",
                  vp.size,
                  routeSnap,
                  url,
                  `Screen endpoint ${url} returned ${shapeOf(body)} instead of a Screen`,
                ),
              );
            } else {
              extractTaps(body, tapsSnap);
              if (!fetchedScreens.has(url)) {
                fetchedScreens.set(url, { url, route: routeSnap, viewport: vp.size, body });
              }
            }
            return;
          }
          if (body && typeof body === "object" && !Array.isArray(body)) {
            if (Array.isArray(body.keys)) {
              for (const entry of body.keys) {
                if (!entry || entry.screen === undefined) continue;
                const key = entry.k || url;
                if (!isScreenLike(entry.screen)) {
                  findingsSnap.push(
                    makeFinding(
                      "app/invalid-screen",
                      vp.size,
                      routeSnap,
                      key,
                      `Stream pane ${key} returned ${shapeOf(entry.screen)} instead of a Screen`,
                    ),
                  );
                } else {
                  extractTaps(entry.screen, tapsSnap);
                  if (!fetchedScreens.has(key)) {
                    fetchedScreens.set(key, { url: key, route: routeSnap, viewport: vp.size, body: entry.screen });
                  }
                }
              }
              return;
            }
            if (isScreenLike(body)) {
              extractTaps(body, tapsSnap);
              if (!fetchedScreens.has(url)) {
                fetchedScreens.set(url, { url, route: routeSnap, viewport: vp.size, body });
              }
              return;
            }
            if (body.root && typeof body.root === "object") {
              extractLayoutNodes(body.root, layoutRoutes);
            }
          }
        })
        .catch(() => {});
      tracker.pendingReads.push(p);
    }
  });

  const routes = [];
  const visited = new Set();
  const queue = [];
  const enqueued = new Set();
  let shotSeq = 0;

  const enqueue = (item) => {
    const key = item.kind === "url" ? item.url : `tab:${item.index}`;
    if (enqueued.has(key) || visited.has(key)) return;
    if (shouldSkip(item.label, config.skip) || (item.url && shouldSkip(item.url, config.skip))) return;
    enqueued.add(key);
    queue.push({ ...item, key });
  };

  const captureShot = async (label) => {
    if (!config.shots) return null;
    const dir = join(config.shots, vp.name);
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `${String(++shotSeq).padStart(2, "0")}-${slugify(label)}.png`);
    await page.screenshot({ path: file }).catch(() => {});
    return file;
  };

  const dedupeFindings = (list) => {
    const seen = new Set();
    return list.filter((f) => {
      const k = `${f.rule}\0${f.at}\0${f.message}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };

  const inspectCurrent = async (label) => {
    for (const f of activeFindings) f.route = label;
    const domFindings = await inspectDom(page, vp.size, label);
    const findings = dedupeFindings([...activeFindings, ...domFindings]);
    const shot = await captureShot(label);
    routes.push({
      route: label,
      url: page.url(),
      pass: findings.every((f) => f.severity !== "error"),
      shot,
      findings,
    });
  };

  const visitTaps = async (parentLabel, parentUrl, taps) => {
    for (const tap of taps) {
      if (visited.size >= config.max_routes) break;
      const tapLabel = `${parentLabel} -> ${tap.label}`;
      const tapKey = `tap:${parentLabel}:${tap.kind}:${tap.label}`;
      if (visited.has(tapKey) || shouldSkip(tap.label, config.skip) || shouldSkip(tapLabel, config.skip)) continue;
      const loc = page.locator(tap.selector).nth(tap.nth ?? 0);
      const canClick = await loc.isVisible().catch(() => false);
      if (!canClick) continue;
      visited.add(tapKey);
      activeRoute = tapLabel;
      activeFindings = [];
      activeScreenTaps = [];
      await loc.click({ timeout: 5000 }).catch((e) => {
        activeFindings.push(makeFinding("app/page-error", vp.size, tapLabel, tap.selector, String(e)));
      });
      await settle(page, tracker);
      await inspectCurrent(tapLabel);
      activeRoute = parentLabel;
      activeFindings = [];
      await restoreParent(page, parentUrl, tracker);
    }
  };

  try {
    activeRoute = routeLabel(config.url, baseUrl);
    activeFindings = [];
    activeScreenTaps = [];
    await page.goto(config.url, { waitUntil: "domcontentloaded", timeout: 15000 });
    await settle(page, tracker);

    const initialUrl = page.url();
    const initialLabel = routeLabel(initialUrl, baseUrl);
    activeRoute = initialLabel;
    visited.add(initialUrl);
    enqueued.add(initialUrl);
    visited.add(config.url);
    enqueued.add(config.url);

    await inspectCurrent(initialLabel);
    const initialTaps = await discoverTapTargets(page, activeScreenTaps);
    for (const target of await discoverNavTargets(page, baseUrl)) enqueue(target);
    for (const hash of layoutRoutes) {
      const normalized = normalizeUrl(hash, baseUrl);
      if (normalized) enqueue({ kind: "url", url: normalized, label: routeLabel(normalized, baseUrl) });
    }
    await visitTaps(initialLabel, initialUrl, initialTaps);

    while (queue.length > 0 && visited.size < config.max_routes) {
      const next = queue.shift();
      if (!next || visited.has(next.key)) continue;
      visited.add(next.key);
      activeRoute = next.label;
      activeFindings = [];
      activeScreenTaps = [];

      if (next.kind === "tab") {
        const btn = page.locator(".b-tabs button.b-tab:not(.b-menu)").nth(next.index);
        if (!(await btn.isVisible().catch(() => false))) continue;
        await btn.click({ timeout: 5000 });
      } else {
        const u = new URL(next.url);
        const cur = new URL(page.url());
        const sameDoc = u.origin === cur.origin && u.pathname === cur.pathname && u.search === cur.search;
        const hashAttr = u.hash;
        await page
          .evaluate(() => {
            for (const dlg of document.querySelectorAll("dialog.md[open]")) {
              if (dlg instanceof HTMLDialogElement) dlg.close();
            }
          })
          .catch(() => {});
        let clicked = false;
        if (sameDoc && hashAttr) {
          const link = page
            .locator(`.sd a.sdk[href="${hashAttr}"], .sdtb a[href="${hashAttr}"], nav.nav a[href="${hashAttr}"]`)
            .first();
          if (await link.isVisible().catch(() => false)) {
            clicked = await link
              .click({ timeout: 2500 })
              .then(() => true)
              .catch(() => false);
          }
        }
        if (!clicked) {
          if (sameDoc && hashAttr) {
            await page.evaluate(
              (h) =>
                new Promise((resolve) => {
                  if (location.hash === h) return resolve(true);
                  const done = () => {
                    removeEventListener("hashchange", done);
                    resolve(true);
                  };
                  addEventListener("hashchange", done, { once: true });
                  setTimeout(done, 300);
                  location.hash = h;
                }),
              hashAttr,
            );
          } else {
            await page.goto(next.url, { waitUntil: "domcontentloaded", timeout: 15000 });
          }
        }
      }

      await settle(page, tracker);
      const landedUrl = page.url();
      visited.add(landedUrl);
      const landedLabel = next.kind === "tab" ? routeLabel(landedUrl, baseUrl) || next.label : next.label;
      activeRoute = landedLabel;
      await inspectCurrent(landedLabel);

      const taps = await discoverTapTargets(page, activeScreenTaps);
      for (const target of await discoverNavTargets(page, baseUrl)) enqueue(target);
      await visitTaps(landedLabel, landedUrl, taps);
    }
  } finally {
    await context.close();
  }

  return { name: vp.name, size: vp.size, routes };
}

async function main() {
  const raw = process.argv[2];
  if (!raw) {
    process.stderr.write("blocks app driver: missing config JSON argument\n");
    process.exit(2);
  }
  const config = JSON.parse(raw);
  const baseUrl = new URL(config.url);
  const { webkit } = loadPlaywright(config.extra_dirs);
  const browser = await webkit.launch();
  const fetchedScreens = new Map();
  const viewports = [];
  try {
    for (const vp of VIEWPORTS) {
      viewports.push(await crawlViewport(browser, vp, config, baseUrl, fetchedScreens));
    }
  } finally {
    await browser.close();
  }
  const result = {
    url: config.url,
    viewports,
    screens: [...fetchedScreens.values()],
  };
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(2);
});
