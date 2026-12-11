/// Sets each pinned cell's `--at` to the width of the cells between it and its edge, so neighbouring pins stack.
export function stick(t: HTMLTableElement) {
  for (const tr of Array.from(t.rows)) {
    const lay = (all: HTMLTableCellElement[], cls: string) =>
      all.reduce((x, e) => {
        if (e.classList.contains(cls)) e.style.setProperty("--at", `${x}px`);
        return x + e.offsetWidth;
      }, 0);
    lay(Array.from(tr.cells), "pin-s");
    lay(Array.from(tr.cells).reverse(), "pin-e");
  }
}
