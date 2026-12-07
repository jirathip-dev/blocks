// Shared by bush and kitchen: a pixel map (one character = one pixel) → <rect> runs, coloured by `ink`.
export function rects(ink, map, x0, y0, u) {
  let s = '';
  map.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      if (c === '.' || c === ' ' || !ink[c]) { i++; continue; }
      let n = 1;
      while (row[i + n] === c) n++;
      const [fill, op] = Array.isArray(ink[c]) ? ink[c] : [ink[c], 1];
      s += `<rect x="${(x0 + i) * u}" y="${(y0 + j) * u}" width="${n * u}" height="${u}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
      i += n;
    }
  });
  return s;
}
