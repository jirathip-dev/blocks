import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";

async function measureOwner(page) {
  return page.evaluate(() => {
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
    };
    const owner = document.querySelector('[data-id="owner"]');
    const agent = document.querySelector('[data-id="chat-m16"]');
    const chatOwner = document.querySelector('[data-id="chat-m17"]');
    const ob = owner.querySelector(":scope > .mb");
    const of = owner.querySelector(":scope > .mf");
    const ot = owner.querySelector(":scope > .mt");
    const ab = agent.querySelector(":scope > .mb");
    const os = getComputedStyle(ob);
    return {
      owner: box(owner),
      ob: box(ob),
      of: box(of),
      ot: box(ot),
      chatOwner: box(chatOwner),
      chatOwnerBubble: box(chatOwner.querySelector(":scope > .mb")),
      agent: box(agent),
      ab: box(ab),
      ownerBg: os.backgroundColor,
      agentBg: getComputedStyle(ab).backgroundColor,
      radius: parseFloat(os.borderTopLeftRadius),
      ownerHasBar: parseFloat(getComputedStyle(ob.firstElementChild).borderLeftWidth),
      kids: [...owner.children].map((c) => c.className.split(" ")[0]),
    };
  });
}

export async function assertOwnerMessage(page, width) {
  const got = await measureOwner(page);
  const share = width <= 600 ? 0.84 : 0.78;
  deepStrictEqual(got.kids, ["mb", "mf", "mt"]);
  ok(Math.abs(got.ob.right - got.owner.right) <= 1, `${width} bubble right`);
  ok(got.ob.left > got.owner.left + got.owner.width * 0.15, `${width} bubble trailing`);
  ok(got.ob.width <= got.owner.width * share + 1, `${width} bubble cap`);
  ok(Math.abs(got.chatOwnerBubble.right - got.chatOwner.right) <= 1, `${width} chat owner right`);
  ok(got.chatOwnerBubble.left > got.chatOwner.left + got.chatOwner.width * 0.2, `${width} chat owner trailing`);
  ok(got.ab.left < got.agent.left + 80, `${width} agent left`);
  strictEqual(got.agentBg, "rgba(0, 0, 0, 0)");
  ok(got.radius > 0, `${width} rounded bubble`);
  strictEqual(got.ownerHasBar, 0, `${width} bubble without bar`);
  const nums = (got.ownerBg.match(/\d*\.?\d+/g) ?? []).map(Number);
  const scale = got.ownerBg.startsWith("color(") ? 255 : 1;
  ok(nums.length >= 3, `${width} tint channels: ${got.ownerBg}`);
  ok((nums[2] - nums[0]) * scale > 15, `${width} accent tint: ${got.ownerBg}`);
  ok(got.of.top >= got.ob.bottom - 1, `${width} files below bubble`);
  ok(Math.abs(got.of.right - got.ob.right) <= 1, `${width} files right`);
  ok(got.of.left > got.owner.left + got.owner.width * 0.15, `${width} files trailing`);
  ok(got.ot.top >= got.of.bottom - 1, `${width} time below files`);
  ok(Math.abs(got.ot.right - got.ob.right) <= 1, `${width} time right`);
}
