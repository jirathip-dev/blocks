const LOW = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const alphas = new Map();
  const alpha = (s) => {
    let a = alphas.get(s);
    if (a !== undefined) return a;
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = s;
    cx.fillRect(0, 0, 1, 1);
    a = cx.getImageData(0, 0, 1, 1).data[3];
    alphas.set(s, a);
    return a;
  };
  const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (e) => {
    const layers = [];
    for (let p = e; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if ((s.backgroundImage !== "none" && p !== document.documentElement) || p.matches("img, video, canvas, svg")) return null;
      const a = alpha(s.backgroundColor);
      if (a > 0) layers.push(s.backgroundColor);
      if (a === 255) break;
    }
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, 1, 1);
    for (let i = layers.length - 1; i >= 0; i--) {
      cx.fillStyle = layers[i];
      cx.fillRect(0, 0, 1, 1);
    }
    return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const texts = Array.from(document.querySelectorAll("#root *")).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility() && e.getBoundingClientRect().width > 1);
  return texts.flatMap((e) => {
    if (e.closest(':disabled,[aria-disabled="true"]')) return [];
    const s = getComputedStyle(e), bg = behind(e);
    if (!bg) return [];
    cx.fillStyle = s.color;
    cx.fillRect(0, 0, 1, 1);
    const fg = [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    const [a, b] = [lum(fg), lum(bg)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    return ratio < (large ? 3 : 4.5) ? [{ at: at(e), detail: `${ratio.toFixed(2)}:1 at ${size} px` }] : [];
  });
};

export const rule = "render/contrast";
export const shot = ({ page }) => page.evaluate(LOW);
