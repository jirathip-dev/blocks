use std::sync::Arc;

use egui::load::{BytesPoll, ImageLoadResult, ImageLoader, ImagePoll, LoadError, SizeHint};
use egui::{ColorImage, Context};

const SIGNATURE: [u8; 8] = [0x89, b'P', b'N', b'G', b'\r', b'\n', 0x1a, b'\n'];
const LEN_BASE: [u16; 29] = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
];
const LEN_EXTRA: [u8; 29] = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE: [u16; 30] = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
    8193, 12289, 16385, 24577,
];
const DIST_EXTRA: [u8; 30] = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const ORDER: [usize; 19] = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

pub(crate) struct Png;

impl ImageLoader for Png {
    fn id(&self) -> &'static str {
        concat!(module_path!(), "::Png")
    }

    fn load(&self, ctx: &Context, uri: &str, _: SizeHint) -> ImageLoadResult {
        match ctx.try_load_bytes(uri)? {
            BytesPoll::Pending { size } => Ok(ImagePoll::Pending { size }),
            BytesPoll::Ready { bytes, .. } if bytes.starts_with(&SIGNATURE) => {
                let image =
                    decode(&bytes).ok_or_else(|| LoadError::Loading(format!("{uri}: a PNG this reader can't read")))?;
                Ok(ImagePoll::Ready { image: Arc::new(image) })
            }
            BytesPoll::Ready { .. } => Err(LoadError::NotSupported),
        }
    }

    fn forget(&self, _: &str) {}

    fn forget_all(&self) {}

    fn byte_size(&self) -> usize {
        0
    }
}

fn be(b: &[u8], at: usize) -> Option<usize> {
    let four: [u8; 4] = b.get(at..at + 4)?.try_into().ok()?;
    usize::try_from(u32::from_be_bytes(four)).ok()
}

fn decode(png: &[u8]) -> Option<ColorImage> {
    let (mut at, mut head, mut z) = (8, None, vec![]);
    while let Some(n) = be(png, at) {
        let data = png.get(at + 8..at + 8 + n)?;
        match png.get(at + 4..at + 8)? {
            b"IHDR" => head = Some((be(data, 0)?, be(data, 4)?, data.get(8..13)?)),
            b"IDAT" => z.extend_from_slice(data),
            _ => {}
        }
        at += 12 + n;
    }
    let (w, h, form) = head?;
    let depth = match form {
        [8, 2, 0, 0, 0] => 3,
        [8, 6, 0, 0, 0] => 4,
        _ => return None,
    };
    let px = unfilter(&inflate(z.get(2..)?)?, w * depth, h, depth)?;
    let rgba: Vec<u8> = px
        .chunks(depth)
        .flat_map(|p| [p.first(), p.get(1), p.get(2), p.get(3).or(Some(&255))].map(|c| c.copied().unwrap_or(255)))
        .collect();
    Some(ColorImage::from_rgba_unmultiplied([w, h], &rgba))
}

fn paeth(a: u8, b: u8, c: u8) -> u8 {
    let (ia, ib, ic) = (i16::from(a), i16::from(b), i16::from(c));
    let p = ia + ib - ic;
    let (pa, pb, pc) = ((p - ia).abs(), (p - ib).abs(), (p - ic).abs());
    if pa <= pb && pa <= pc {
        a
    } else if pb <= pc {
        b
    } else {
        c
    }
}

fn unfilter(raw: &[u8], stride: usize, h: usize, depth: usize) -> Option<Vec<u8>> {
    let mut out: Vec<u8> = Vec::with_capacity(stride * h);
    for y in 0..h {
        let line = raw.get(y * (stride + 1)..(y + 1) * (stride + 1))?;
        let (&kind, line) = line.split_first()?;
        let top = y * stride;
        for (x, &v) in line.iter().enumerate() {
            let left = x
                .checked_sub(depth)
                .and_then(|i| out.get(top + i))
                .copied()
                .unwrap_or(0);
            let up = top
                .checked_sub(stride)
                .and_then(|i| out.get(i + x))
                .copied()
                .unwrap_or(0);
            let corner = (top.checked_sub(stride), x.checked_sub(depth));
            let corner = corner
                .0
                .zip(corner.1)
                .and_then(|(r, c)| out.get(r + c))
                .copied()
                .unwrap_or(0);
            let guess = match kind {
                0 => 0,
                1 => left,
                2 => up,
                3 => left.midpoint(up),
                4 => paeth(left, up, corner),
                _ => return None,
            };
            out.push(v.wrapping_add(guess));
        }
    }
    Some(out)
}

struct Bits<'a> {
    data: &'a [u8],
    at: usize,
}

impl Bits<'_> {
    fn bit(&mut self) -> Option<usize> {
        let byte = self.data.get(self.at / 8)?;
        let b = usize::from(byte >> (self.at % 8) & 1);
        self.at += 1;
        Some(b)
    }

    fn take(&mut self, n: u8) -> Option<usize> {
        (0..n).try_fold(0, |v, i| Some(v | self.bit()? << i))
    }
}

struct Huff {
    counts: [usize; 16],
    symbols: Vec<usize>,
}

impl Huff {
    fn new(lengths: &[u8]) -> Self {
        let mut counts = [0; 16];
        for &l in lengths.iter().filter(|l| **l > 0) {
            if let Some(c) = counts.get_mut(usize::from(l)) {
                *c += 1;
            }
        }
        let symbols = (1..16u8)
            .flat_map(|len| {
                lengths
                    .iter()
                    .enumerate()
                    .filter(move |(_, l)| **l == len)
                    .map(|(s, _)| s)
            })
            .collect();
        Self { counts, symbols }
    }

    fn read(&self, b: &mut Bits<'_>) -> Option<usize> {
        let (mut code, mut first, mut index) = (0, 0, 0);
        for count in self.counts.iter().skip(1) {
            code |= b.bit()?;
            if code < first + count {
                return self.symbols.get(index + code - first).copied();
            }
            index += count;
            first = (first + count) << 1;
            code <<= 1;
        }
        None
    }
}

fn fixed() -> (Huff, Huff) {
    let lit: Vec<u8> = (0..288)
        .map(|s| match s {
            144..256 => 9,
            256..280 => 7,
            _ => 8,
        })
        .collect();
    (Huff::new(&lit), Huff::new(&[5; 30]))
}

fn dynamic(b: &mut Bits<'_>) -> Option<(Huff, Huff)> {
    let lit = b.take(5)? + 257;
    let dist = b.take(5)? + 1;
    let mut code = [0u8; 19];
    for &i in ORDER.iter().take(b.take(4)? + 4) {
        *code.get_mut(i)? = u8::try_from(b.take(3)?).ok()?;
    }
    let code = Huff::new(&code);
    let mut lengths: Vec<u8> = Vec::with_capacity(lit + dist);
    while lengths.len() < lit + dist {
        let (len, times) = match code.read(b)? {
            s @ 0..16 => (u8::try_from(s).ok()?, 1),
            16 => (*lengths.last()?, 3 + b.take(2)?),
            17 => (0, 3 + b.take(3)?),
            _ => (0, 11 + b.take(7)?),
        };
        lengths.extend(std::iter::repeat_n(len, times));
    }
    Some((Huff::new(lengths.get(..lit)?), Huff::new(lengths.get(lit..)?)))
}

fn inflate(z: &[u8]) -> Option<Vec<u8>> {
    let (mut b, mut out) = (Bits { data: z, at: 0 }, vec![]);
    loop {
        let last = b.bit()? == 1;
        match b.take(2)? {
            0 => {
                let at = b.at.div_ceil(8);
                let len = usize::from(u16::from_le_bytes([*z.get(at)?, *z.get(at + 1)?]));
                out.extend_from_slice(z.get(at + 4..at + 4 + len)?);
                b.at = (at + 4 + len) * 8;
            }
            kind => {
                let (lit, dist) = if kind == 1 { fixed() } else { dynamic(&mut b)? };
                codes(&mut b, &mut out, &lit, &dist)?;
            }
        }
        if last {
            return Some(out);
        }
    }
}

fn codes(b: &mut Bits<'_>, out: &mut Vec<u8>, lit: &Huff, dist: &Huff) -> Option<()> {
    loop {
        let s = lit.read(b)?;
        let Some(s) = s.checked_sub(256) else {
            out.push(u8::try_from(s).ok()?);
            continue;
        };
        let Some(s) = s.checked_sub(1) else {
            return Some(());
        };
        let len = usize::from(*LEN_BASE.get(s)?) + b.take(*LEN_EXTRA.get(s)?)?;
        let d = dist.read(b)?;
        let back = usize::from(*DIST_BASE.get(d)?) + b.take(*DIST_EXTRA.get(d)?)?;
        let from = out.len().checked_sub(back)?;
        for i in from..from + len {
            out.push(*out.get(i)?);
        }
    }
}
