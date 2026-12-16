type Opts = { label: string; ghost: { src: string; opacity: number }; w(key: string): string; pick(): void };
type Shot = { blob: Blob; url: string };
type S = { o: Opts; cam: "wait" | "on" | "none" | "denied"; opacity: number; shot?: Shot | undefined; box: HTMLElement; video: HTMLVideoElement; close(out?: Blob): void };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};
const btn = (label: string, f: () => unknown, cls = "", name = "") => {
  const b = Object.assign(el("button", cls, ...(label ? [el("span", "", label)] : [])), { type: "button", onclick: f });
  if (name) b.setAttribute("aria-label", name);
  return b;
};
const pic = (src: string, alt: string, cls = "") => {
  const im = Object.assign(el("img", cls), { src, alt });
  if (!alt) im.setAttribute("aria-hidden", "true");
  return im;
};
const still = (v: HTMLVideoElement): Promise<Blob | null> => {
  const c = Object.assign(document.createElement("canvas"), { width: v.videoWidth, height: v.videoHeight });
  c.getContext("2d")?.drawImage(v, 0, 0);
  return new Promise((done) => c.toBlob(done, "image/jpeg", 0.92));
};
const go = (s: S, next: Partial<S>) => (Object.assign(s, next), paint(s));

function live(s: S): HTMLElement[] {
  const v = el("div", "gcv"), { video } = s;
  if (video.videoWidth) v.style.setProperty("--ar", `${video.videoWidth} / ${video.videoHeight}`);
  const ghost = pic(s.o.ghost.src, "", "gcg");
  const slide = Object.assign(el("input", "gcs"), { type: "range", min: "0", max: "100", step: "1", value: String(s.opacity) });
  slide.setAttribute("aria-label", s.o.w("ghost"));
  const set = () => {
    s.opacity = Number(slide.value);
    ghost.style.opacity = String(s.opacity / 100);
    slide.setAttribute("aria-valuetext", `${s.opacity} %`);
  };
  slide.oninput = set;
  set();
  const take = btn("", async () => {
    const blob = await still(video);
    if (blob) go(s, { shot: { blob, url: URL.createObjectURL(blob) } });
  }, "gco", s.o.w("camera"));
  take.disabled = s.cam !== "on";
  take.append(el("i"));
  v.append(video, ghost, el("div", "gcb", slide, take));
  if (s.cam === "on") video.play().catch(() => null);
  return [v];
}

function off(s: S): HTMLElement[] {
  const pick = btn(s.o.w("camOpen"), () => (s.o.pick(), s.close()));
  return [el("div", "sne", el("b", "", s.o.w(s.cam === "denied" ? "camBlocked" : "camNone")), el("span", "", s.o.w("camPick")), pick)];
}

function check(s: S, shot: Shot): HTMLElement[] {
  const side = (k: string, src: string) => el("figure", "gcf", pic(src, s.o.w(k)), el("figcaption", "", s.o.w(k)));
  const again = () => (URL.revokeObjectURL(shot.url), go(s, { shot: undefined }));
  return [el("div", "gcp", side("before", s.o.ghost.src), side("after", shot.url)), el("div", "sna gca", btn(s.o.w("retake"), again), btn(s.o.w("usePhoto"), () => s.close(shot.blob)))];
}

function paint(s: S): void {
  const { shot } = s, none = s.cam === "none" || s.cam === "denied";
  s.box.className = `gcn${shot ? " check" : ""}`;
  const head = el("div", "gch", btn("×", () => s.close(), "gcx", s.o.w("close")), el("span", "tw", s.o.label));
  const view = () => (none ? off(s) : live(s));
  s.box.replaceChildren(head, ...(shot ? check(s, shot) : view()));
}

function start(s: S, dlg: HTMLDialogElement): void {
  if (!navigator.mediaDevices?.getUserMedia) return go(s, { cam: "none" });
  s.video.onloadedmetadata = () => s.shot || paint(s);
  navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 2560 }, height: { ideal: 1920 } } }).then(
    (m) => {
      if (!dlg.isConnected) return m.getTracks().forEach((t) => t.stop());
      s.video.srcObject = m;
      go(s, { cam: "on" });
    },
    (e: unknown) => go(s, { cam: e instanceof DOMException && e.name === "NotAllowedError" ? "denied" : "none" }),
  );
}

/// Opens a full-screen camera with `ghost` over the live picture at a percent the user slides, then the before and the new photo side by side with retake and use; the photo used, or `undefined` when it is closed.
export function camera(o: Opts): Promise<Blob | undefined> {
  const dlg = el("dialog", "scd gcd"), video = Object.assign(el("video"), { muted: true, playsInline: true, autoplay: true });
  video.setAttribute("aria-hidden", "true");
  return new Promise((done) => {
    const s: S = { o, cam: "wait", opacity: Math.min(100, Math.max(0, Math.round(o.ghost.opacity))), box: el("div", "gcn"), video, close: () => null };
    s.close = (out) => {
      if (video.srcObject instanceof MediaStream) video.srcObject.getTracks().forEach((t) => t.stop());
      if (s.shot && out !== s.shot.blob) URL.revokeObjectURL(s.shot.url);
      dlg.close();
      dlg.remove();
      done(out);
    };
    dlg.setAttribute("aria-label", o.label);
    dlg.append(s.box);
    dlg.addEventListener("cancel", (e) => (e.preventDefault(), s.close()));
    document.body.append(dlg);
    dlg.showModal();
    paint(s);
    start(s, dlg);
  });
}
