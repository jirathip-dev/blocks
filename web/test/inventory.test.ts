import { deepStrictEqual, ok } from "node:assert/strict";
import { createServer } from "node:http";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runDriver } from "./driver.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const driver = join(root, "crates/blocks-cli/templates/inventory/driver.mjs");

const LEGACY_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Legacy Orders</title></head>
<body>
  <header>
    <button data-action="order_new">New order</button>
    <button data-action="order_purge" data-confirm="Purge all drafts?" class="btn-danger">Purge drafts</button>
    <a href="/docs/orders">Docs</a>
    <button id="menu-btn" aria-haspopup="menu" aria-expanded="false">More actions</button>
    <div id="menu-pop" role="menu" hidden>
      <button role="menuitem" data-action="order_sync">Sync ERP</button>
    </div>
    <button id="menu-btn-2" aria-expanded="false">Secondary actions</button>
    <div id="menu-pop-2" hidden>
      <button data-action="order_archive">Archive batch</button>
    </div>
    <button id="open-dlg" aria-haspopup="dialog">Settings modal</button>
  </header>

  <section class="kpis">
    <div data-stat-label="Gross revenue"><span>$48,200</span></div>
    <dl>
      <dt>Region</dt>
      <dd>APAC</dd>
    </dl>
  </section>

  <form>
    <label for="q">Search</label>
    <input id="q" name="q" type="search" required />
    <label for="status">Status</label>
    <select id="status" name="status">
      <option value="open">Open</option>
      <option value="paid">Paid</option>
    </select>
  </form>

  <div role="tablist">
    <button role="tab" aria-selected="true" data-tab="list">All orders</button>
    <button role="tab" aria-selected="false" data-tab="audit">Audit log</button>
  </div>
  <section id="panel-list">
    <table>
      <thead>
        <tr>
          <th data-key="code">Order #</th>
          <th data-key="customer">Customer</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>ORD-1</td><td>Acme</td></tr>
      </tbody>
      <tfoot>
        <tr><td>Grand Total</td><td>$48,200</td></tr>
      </tfoot>
    </table>
  </section>
  <section id="panel-audit" hidden>
    <button data-action="audit_export">Export audit</button>
  </section>

  <details>
    <summary>Advanced filters</summary>
    <label for="warehouse">Warehouse</label>
    <input id="warehouse" name="warehouse" type="text" />
  </details>
  <details>
    <summary>Export options</summary>
    <button data-action="export_pdf">Export PDF</button>
  </details>

  <dialog id="settings-dlg">
    <h2>Order settings</h2>
    <button data-action="save_settings">Save settings</button>
  </dialog>

  <script>
    const menuBtn = document.getElementById("menu-btn");
    const menuPop = document.getElementById("menu-pop");
    menuBtn.addEventListener("click", () => {
      const open = menuPop.hidden;
      menuPop.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    const menuBtn2 = document.getElementById("menu-btn-2");
    const menuPop2 = document.getElementById("menu-pop-2");
    menuBtn2.addEventListener("click", () => {
      const open = menuPop2.hidden;
      menuPop2.hidden = !open;
      menuBtn2.setAttribute("aria-expanded", String(open));
    });
    document.getElementById("open-dlg").addEventListener("click", () => {
      document.getElementById("settings-dlg").showModal();
    });
    for (const tab of document.querySelectorAll('[role="tab"]')) {
      tab.addEventListener("click", () => {
        for (const t of document.querySelectorAll('[role="tab"]')) {
          t.setAttribute("aria-selected", String(t === tab));
        }
        const which = tab.getAttribute("data-tab");
        document.getElementById("panel-list").hidden = which !== "list";
        document.getElementById("panel-audit").hidden = which !== "audit";
      });
    }
  </script>
</body>
</html>`;

let server;
let baseUrl;

before(async () => {
  server = createServer((_req, res) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(LEGACY_HTML);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function extract(url) {
  return runDriver(driver, { url, extra_dirs: [join(root, "web")] }, root);
}

test("playwright webkit inventory driver deterministically extracts actions, fields, data, and 1-click views", async () => {
  const first = await extract(`${baseUrl}/orders`);
  const second = await extract(`${baseUrl}/orders`);
  deepStrictEqual(first, second);

  ok(first.actions.some((a) => a.id === "order_new" && a.label === "New order"));
  ok(first.actions.some((a) => a.id === "order_purge" && a.destructive === true && a.confirm === true));
  ok(first.actions.some((a) => a.href === "/docs/orders" && a.label === "Docs"));
  ok(!first.actions.some((a) => a.label === "More actions"));
  ok(first.actions.some((a) => a.id === "order_sync" && a.label === "Sync ERP"));
  ok(first.actions.some((a) => a.id === "order_archive" && a.label === "Archive batch"));
  ok(first.actions.some((a) => a.id === "audit_export" && a.label === "Export audit"));
  ok(first.actions.some((a) => a.id === "export_pdf" && a.label === "Export PDF"));
  ok(first.actions.some((a) => a.id === "save_settings" && a.label === "Save settings"));

  ok(first.fields.some((f) => f.name === "q" && f.required === true));
  ok(
    first.fields.some(
      (f) => f.name === "status" && Array.isArray(f.options) && f.options.includes("Open") && f.options.includes("Paid"),
    ),
  );
  ok(first.fields.some((f) => f.name === "warehouse"));

  ok(first.data.some((d) => d.kind === "column" && d.key === "code" && d.label === "Order #"));
  ok(first.data.some((d) => d.kind === "column" && d.key === "customer" && d.label === "Customer"));
  ok(first.data.some((d) => d.kind === "summary" && d.label === "Grand Total"));
  ok(first.data.some((d) => d.kind === "stat" && d.label === "Gross revenue"));
  ok(first.data.some((d) => d.kind === "field" && d.label === "Region"));

  ok(first.views.some((v) => v.kind === "tab" && v.label === "Audit log"));
  ok(first.views.some((v) => v.kind === "section" && v.label === "Advanced filters"));
  ok(first.views.some((v) => v.kind === "section" && v.label === "Export options"));
  ok(first.views.some((v) => v.kind === "modal" && v.label === "Order settings"));
});
