import { loadPlaywright } from "../playwright.mjs";

async function extractDom(page, containerHint) {
  return page.evaluate((hint) => {
    const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();
    const isVisible = (el) => {
      if (!el || !(el instanceof Element)) return false;
      if (el.closest("[hidden], [aria-hidden='true']")) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 || rect.height > 0 || el.tagName === "OPTION";
    };
    const textOf = (el) => {
      const aria = clean(el.getAttribute("aria-label"));
      if (aria) return aria;
      const labelled = el.getAttribute("aria-labelledby");
      if (labelled) {
        const parts = labelled
          .split(/\s+/)
          .map((id) => clean(document.getElementById(id)?.textContent))
          .filter(Boolean);
        if (parts.length) return parts.join(" ");
      }
      const txt = clean(el.innerText || el.textContent);
      if (txt) return txt;
      return clean(el.getAttribute("title") || el.getAttribute("value"));
    };
    const containerOf = (el) => {
      if (el.closest("dialog, [role='dialog'], [role='alertdialog'], [data-modal]")) return "modal";
      if (el.closest("[data-drawer], [data-sheet]")) return "drawer";
      if (el.closest("[role='menu'], [data-menu]")) return "menu";
      if (el.closest("[role='tabpanel']")) return "tab";
      if (el.closest("details")) return "section.fold";
      if (el.closest("[data-filter-bar], .filter-bar, .filters, [role='search']")) return "filter-bar";
      if (el.closest("dl, [data-description-list]")) return "description-list";
      if (el.closest("[role='toolbar'], [data-toolbar]")) return "toolbar";
      if (el.closest("nav, [role='navigation']")) return "nav";
      if (el.closest("table, [role='grid']")) return "table";
      if (el.closest("footer")) return "footer";
      if (el.closest("form")) return "form";
      return hint || "dom";
    };
    const atOf = (el, fallback) => {
      const tag = el.tagName.toLowerCase();
      if (el.id) return `${tag}#${el.id}`;
      const name = el.getAttribute("name") || el.getAttribute("data-action") || el.getAttribute("data-key");
      if (name) return `${tag}[${name}]`;
      return `${containerOf(el)}/${tag}:${fallback}`;
    };
    const isDestructive = (el) => {
      if (el.hasAttribute("data-destructive") && el.getAttribute("data-destructive") !== "false") return true;
      if (el.getAttribute("data-tone") === "bad") return true;
      const cls = (el.className && typeof el.className === "string" ? el.className : "").toLowerCase();
      return /\b(destructive|danger|btn-danger|btn-destructive)\b/.test(cls);
    };
    const hasConfirm = (el) => {
      if (el.hasAttribute("data-confirm") && el.getAttribute("data-confirm") !== "false") return true;
      if (el.hasAttribute("data-confirm-title")) return true;
      if (el.getAttribute("data-requires-confirm") === "true") return true;
      const onclick = el.getAttribute("onclick") || "";
      if (/\bconfirm\s*\(/.test(onclick)) return true;
      const controls = el.getAttribute("aria-controls");
      if (controls) {
        const target = document.getElementById(controls);
        if (target && (target.getAttribute("role") === "alertdialog" || target.hasAttribute("data-confirm"))) {
          return true;
        }
      }
      return false;
    };

    const actions = [];
    const fields = [];
    const data = [];
    const views = [];

    const actionSel =
      "button, [role='button'], a[href], [role='link'], [role='menuitem'], input[type='submit'], input[type='button'], input[type='reset']";
    for (const el of document.querySelectorAll(actionSel)) {
      if (!isVisible(el)) continue;
      if (el.getAttribute("role") === "tab") continue;
      const label = textOf(el);
      const id =
        clean(el.getAttribute("data-action") || el.getAttribute("data-action-id") || el.getAttribute("name")) ||
        null;
      const rawHref = el.getAttribute("href");
      const href =
        rawHref && rawHref.trim() !== "#" && !rawHref.trim().toLowerCase().startsWith("javascript:")
          ? clean(rawHref)
          : null;
      const hasMenuPopup = (el.getAttribute("aria-haspopup") || "").trim().toLowerCase() === "menu";
      if (hasMenuPopup && !id && !href) continue;
      if (!label && !id && !href) continue;
      actions.push({
        label,
        id,
        href,
        destructive: isDestructive(el),
        confirm: hasConfirm(el),
        container: containerOf(el),
        at: atOf(el, label || id || href || "action"),
      });
    }

    const fieldLabel = (el) => {
      if (el.id) {
        const forEl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (forEl) {
          const t = clean(forEl.textContent);
          if (t) return t;
        }
      }
      const wrap = el.closest("label");
      if (wrap) {
        const clone = wrap.cloneNode(true);
        for (const sub of clone.querySelectorAll("input, select, textarea")) sub.remove();
        const t = clean(clone.textContent);
        if (t) return t;
      }
      return clean(el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.getAttribute("title")) || null;
    };

    const fieldSel =
      "input:not([type='submit']):not([type='button']):not([type='reset']):not([type='hidden']):not([type='image']), select, textarea, [role='combobox'], [role='searchbox'], [role='textbox'], [role='spinbutton'], [role='slider'], [role='switch'], [role='checkbox']";
    for (const el of document.querySelectorAll(fieldSel)) {
      if (!isVisible(el)) continue;
      const tag = el.tagName.toLowerCase();
      const label = fieldLabel(el);
      const name =
        clean(
          el.getAttribute("name") ||
            el.getAttribute("data-field") ||
            el.getAttribute("data-filter") ||
            el.id ||
            label,
        );
      if (!name) continue;
      let kind = tag;
      if (tag === "select") kind = "picker";
      else if (tag === "textarea") kind = "text";
      else if (tag === "input") {
        const t = (el.getAttribute("type") || "text").toLowerCase();
        kind = t === "checkbox" ? "toggle" : t === "file" ? "upload" : t === "range" ? "slider" : t;
      } else {
        kind = el.getAttribute("role") || "text";
      }
      const options = [];
      if (tag === "select") {
        for (const opt of el.querySelectorAll("option")) {
          const val = clean(opt.getAttribute("value") || opt.textContent);
          const lbl = clean(opt.textContent);
          if (opt.disabled && !val) continue;
          if (lbl) options.push(lbl);
        }
      }
      const dataOpts = el.getAttribute("data-options");
      if (dataOpts) {
        for (const part of dataOpts.split(",")) {
          const t = clean(part);
          if (t) options.push(t);
        }
      }
      fields.push({
        name,
        label,
        kind,
        required: Boolean(el.required || el.getAttribute("aria-required") === "true"),
        options,
        container: containerOf(el),
        at: atOf(el, name),
      });
    }

    for (const th of document.querySelectorAll("table thead th, table tr:first-child th, [role='columnheader']")) {
      if (!isVisible(th)) continue;
      const label = clean(th.textContent);
      const key = clean(th.getAttribute("data-column-key") || th.getAttribute("data-key") || th.id) || null;
      if (!label && !key) continue;
      data.push({
        kind: "column",
        key,
        label,
        container: "table",
        at: atOf(th, label || key || "col"),
      });
    }

    for (const row of document.querySelectorAll("table tfoot tr, [data-total], [data-summary]")) {
      if (!isVisible(row)) continue;
      const firstCell = row.querySelector("th, td");
      const label =
        clean(row.getAttribute("data-summary") || row.getAttribute("data-total") || firstCell?.textContent || row.textContent) ||
        "Total";
      const key = clean(row.getAttribute("data-key") || row.id) || null;
      data.push({
        kind: "summary",
        key,
        label,
        container: "table.total",
        at: atOf(row, label),
      });
    }

    for (const stat of document.querySelectorAll("[data-stat], [data-stat-label], [data-kpi], [data-metric], .stat, .kpi, .metric")) {
      if (!isVisible(stat)) continue;
      const lblEl = stat.querySelector(".label, .stat-label, .kpi-label, dt, h3, h4, small");
      const label = clean(
        stat.getAttribute("data-stat") ||
          stat.getAttribute("data-stat-label") ||
          stat.getAttribute("data-kpi") ||
          stat.getAttribute("data-metric") ||
          stat.getAttribute("data-label") ||
          lblEl?.textContent,
      );
      const key = clean(stat.getAttribute("data-key") || stat.id) || null;
      if (!label && !key) continue;
      data.push({
        kind: "stat",
        key,
        label: label || key,
        container: containerOf(stat) === "dom" ? "stat" : containerOf(stat),
        at: atOf(stat, label || key),
      });
    }

    for (const dt of document.querySelectorAll("dl > dt")) {
      if (!isVisible(dt)) continue;
      const label = clean(dt.textContent);
      if (!label) continue;
      const key = clean(dt.getAttribute("data-key") || dt.id) || null;
      data.push({
        kind: "field",
        key,
        label,
        container: "description-list",
        at: atOf(dt, label),
      });
    }

    for (const kv of document.querySelectorAll("[data-field-key], [data-kv]")) {
      if (!isVisible(kv)) continue;
      const key = clean(kv.getAttribute("data-field-key") || kv.getAttribute("data-key") || kv.id) || null;
      const lblEl = kv.querySelector(".label, .key, dt, th");
      const label = clean(kv.getAttribute("data-kv") || kv.getAttribute("data-label") || lblEl?.textContent || key);
      if (!label && !key) continue;
      data.push({
        kind: "field",
        key,
        label: label || key,
        container: containerOf(kv),
        at: atOf(kv, label || key),
      });
    }

    for (const tab of document.querySelectorAll("[role='tab']")) {
      if (!isVisible(tab)) continue;
      const label = textOf(tab);
      if (!label) continue;
      views.push({
        kind: "tab",
        id: clean(tab.id || tab.getAttribute("aria-controls")) || null,
        label,
        at: atOf(tab, label),
      });
    }

    for (const det of document.querySelectorAll("details")) {
      if (!isVisible(det)) continue;
      const sum = det.querySelector(":scope > summary");
      const label = clean(sum?.textContent || det.id || "section");
      views.push({
        kind: "section",
        id: clean(det.id) || null,
        label,
        at: atOf(det, label),
      });
    }

    for (const dlg of document.querySelectorAll("dialog, [role='dialog'], [role='alertdialog'], [data-modal], [data-drawer], [data-sheet]")) {
      const heading = dlg.querySelector("h1, h2, h3, [data-title]");
      const label = clean(
        dlg.getAttribute("aria-label") ||
          heading?.textContent ||
          dlg.getAttribute("data-modal") ||
          dlg.getAttribute("data-drawer") ||
          dlg.getAttribute("data-sheet") ||
          dlg.id ||
          "dialog",
      );
      const isDrawer = dlg.hasAttribute("data-drawer") || dlg.hasAttribute("data-sheet");
      views.push({
        kind: isDrawer ? "drawer" : "modal",
        id: clean(dlg.id) || null,
        label,
        at: atOf(dlg, label),
      });
    }

    return { actions, fields, data, views };
  }, containerHint);
}

function mergeBatch(dst, batch) {
  dst.actions.push(...batch.actions);
  dst.fields.push(...batch.fields);
  dst.data.push(...batch.data);
  dst.views.push(...batch.views);
}

async function clickSafeDisclosures(page, inv) {
  const tabHandles = (await page.locator("[role='tab']").elementHandles()).slice(0, 20);
  try {
    for (const tab of tabHandles) {
      if (!(await tab.isVisible().catch(() => false))) continue;
      const selected = await tab.getAttribute("aria-selected").catch(() => null);
      if (selected === "true") continue;
      await tab.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(80);
      mergeBatch(inv, await extractDom(page, "tab"));
    }
  } finally {
    await Promise.all(tabHandles.map((h) => h.dispose().catch(() => {})));
  }

  const summaryHandles = (await page.locator("details:not([open]) > summary").elementHandles()).slice(0, 20);
  try {
    for (const sum of summaryHandles) {
      if (!(await sum.isVisible().catch(() => false))) continue;
      await sum.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(60);
      mergeBatch(inv, await extractDom(page, "section.fold"));
    }
  } finally {
    await Promise.all(summaryHandles.map((h) => h.dispose().catch(() => {})));
  }

  const triggerHandles = (
    await page
      .locator(
        "[aria-expanded='false'], [aria-haspopup='menu'], [aria-haspopup='dialog'], [data-open-modal], [data-open-drawer], [data-open-sheet]",
      )
      .elementHandles()
  ).slice(0, 25);
  try {
    for (const trig of triggerHandles) {
      if (!(await trig.isVisible().catch(() => false))) continue;
      const skip = await trig
        .evaluate((el) => {
          if (el.hasAttribute("data-destructive") && el.getAttribute("data-destructive") !== "false") return true;
          if (el.getAttribute("data-tone") === "bad") return true;
          const cls = (typeof el.className === "string" ? el.className : "").toLowerCase();
          return /\b(destructive|danger|btn-danger|btn-destructive)\b/.test(cls);
        })
        .catch(() => true);
      if (skip) continue;
      const popup = await trig.getAttribute("aria-haspopup").catch(() => null);
      const isModal =
        popup === "dialog" ||
        (await trig.getAttribute("data-open-modal").catch(() => null)) !== null ||
        (await trig.getAttribute("data-open-drawer").catch(() => null)) !== null ||
        (await trig.getAttribute("data-open-sheet").catch(() => null)) !== null;
      await trig.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(100);
      mergeBatch(inv, await extractDom(page, isModal ? "modal" : "menu"));
      if (isModal) {
        await page.keyboard.press("Escape").catch(() => {});
        await page.waitForTimeout(60);
      }
    }
  } finally {
    await Promise.all(triggerHandles.map((h) => h.dispose().catch(() => {})));
  }
}

async function main() {
  const rawArg = process.argv[2];
  if (!rawArg) {
    throw new Error("missing driver JSON payload");
  }
  const cfg = JSON.parse(rawArg);
  const { webkit } = loadPlaywright(cfg.extra_dirs);
  const browser = await webkit.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(cfg.url, { waitUntil: "load", timeout: 30000 });
    await page.waitForTimeout(150);

    const inv = {
      version: 1,
      sources: [cfg.source],
      actions: [],
      fields: [],
      data: [],
      views: [],
    };
    mergeBatch(inv, await extractDom(page, "dom"));
    await clickSafeDisclosures(page, inv);

    process.stdout.write(`${JSON.stringify(inv)}\n`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  process.stderr.write(`${err?.message ?? err}\n`);
  process.exit(1);
});
