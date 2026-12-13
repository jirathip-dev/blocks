use std::fmt;
use std::io::{self, Write};
use std::time::Duration;

use brotli::CompressorWriter;
use flate2::write::GzEncoder;
use flate2::Compression;

const BROTLI_BUF: usize = 4096;
const BROTLI_QUALITY: u32 = 4;
const BROTLI_LGWIN: u32 = 18;

/// Failure encoding or flushing a compressed SSE stream.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CodecError(String);

impl fmt::Display for CodecError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for CodecError {}

impl From<io::Error> for CodecError {
    fn from(err: io::Error) -> Self {
        Self(err.to_string())
    }
}

/// Negotiated HTTP content encoding for one SSE stream.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Encoding {
    Brotli,
    Gzip,
    Identity,
}

impl Encoding {
    /// Negotiates the best supported encoding from an RFC 9110 `Accept-Encoding` header.
    pub fn negotiate(accept_encoding: Option<&str>) -> Self {
        let Some(raw) = accept_encoding else {
            return Self::Identity;
        };
        let mut br: Option<u16> = None;
        let mut gzip: Option<u16> = None;
        let mut identity: Option<u16> = None;
        let mut wildcard: Option<u16> = None;

        for item in raw.split(',') {
            let Some((coding, q)) = parse_coding_item(item) else {
                continue;
            };
            if coding.eq_ignore_ascii_case("br") {
                br = Some(br.map_or(q, |prev| prev.max(q)));
            } else if coding.eq_ignore_ascii_case("gzip") || coding.eq_ignore_ascii_case("x-gzip") {
                gzip = Some(gzip.map_or(q, |prev| prev.max(q)));
            } else if coding.eq_ignore_ascii_case("identity") {
                identity = Some(identity.map_or(q, |prev| prev.max(q)));
            } else if coding == "*" {
                wildcard = Some(wildcard.map_or(q, |prev| prev.max(q)));
            }
        }

        let br_q = br.or(wildcard).unwrap_or(0);
        let gzip_q = gzip.or(wildcard).unwrap_or(0);
        let id_q = identity.or(wildcard).unwrap_or(1);

        if br_q > 0 && br_q >= gzip_q && br_q >= id_q {
            Self::Brotli
        } else if gzip_q > 0 && gzip_q >= id_q {
            Self::Gzip
        } else {
            Self::Identity
        }
    }

    /// HTTP `Content-Encoding` header value, or `None` when uncompressed.
    pub fn header_value(self) -> Option<&'static str> {
        match self {
            Self::Brotli => Some("br"),
            Self::Gzip => Some("gzip"),
            Self::Identity => None,
        }
    }
}

fn parse_coding_item(item: &str) -> Option<(&str, u16)> {
    let mut parts = item.split(';');
    let coding = parts.next()?.trim();
    if coding.is_empty() {
        return None;
    }
    let mut q: u16 = 1000;
    for param in parts {
        let param = param.trim();
        let Some((k, v)) = param.split_once('=') else {
            continue;
        };
        if k.trim().eq_ignore_ascii_case("q") {
            q = parse_qvalue(v.trim())?;
        }
    }
    Some((coding, q))
}

fn parse_qvalue(raw: &str) -> Option<u16> {
    if raw.is_empty() {
        return None;
    }
    let (whole, frac) = raw.split_once('.').map_or((raw, None), |(w, f)| (w, Some(f)));
    match whole {
        "1" => matches!(frac, None | Some("" | "0" | "00" | "000")).then_some(1000),
        "0" => match frac {
            None | Some("") => Some(0),
            Some(f) if f.len() <= 3 && f.as_bytes().iter().all(u8::is_ascii_digit) => {
                let mut val: u16 = 0;
                let mut mult: u16 = 100;
                for b in f.bytes() {
                    val = val.saturating_add(u16::from(b.saturating_sub(b'0')).saturating_mul(mult));
                    mult /= 10;
                }
                Some(val)
            }
            Some(_) => None,
        },
        _ => None,
    }
}

enum EncoderInner {
    Brotli(Box<CompressorWriter<Vec<u8>>>),
    Gzip(Box<GzEncoder<Vec<u8>>>),
    Identity(Vec<u8>),
}

/// One long-lived streaming compressor and SSE text framer; sans-IO.
pub struct StreamEncoder {
    inner: EncoderInner,
}

impl StreamEncoder {
    /// Creates a continuous streaming encoder for the negotiated `encoding`.
    pub fn new(encoding: Encoding) -> Self {
        let inner = match encoding {
            Encoding::Brotli => EncoderInner::Brotli(Box::new(CompressorWriter::new(
                Vec::new(),
                BROTLI_BUF,
                BROTLI_QUALITY,
                BROTLI_LGWIN,
            ))),
            Encoding::Gzip => EncoderInner::Gzip(Box::new(GzEncoder::new(Vec::new(), Compression::default()))),
            Encoding::Identity => EncoderInner::Identity(Vec::new()),
        };
        Self { inner }
    }

    /// Writes the SSE `retry:` directive line into the current event block.
    pub fn push_retry(&mut self, retry: Duration) -> Result<(), CodecError> {
        let line = format!("retry: {}\n", retry.as_millis());
        self.write_raw(line.as_bytes())
    }

    /// Writes one SSE event block with optional `id` and `event` fields and `data` payload.
    pub fn push_event(&mut self, id: Option<&str>, event: Option<&str>, data: &str) -> Result<(), CodecError> {
        if let Some(id) = id {
            self.write_raw(b"id: ")?;
            self.write_sanitized(id)?;
            self.write_raw(b"\n")?;
        }
        if let Some(event) = event {
            self.write_raw(b"event: ")?;
            self.write_sanitized(event)?;
            self.write_raw(b"\n")?;
        }
        let mut parts = data.split('\n').peekable();
        while let Some(part) = parts.next() {
            let trimmed = if parts.peek().is_some() {
                part.strip_suffix('\r').unwrap_or(part)
            } else {
                part
            };
            for line in trimmed.split('\r') {
                self.write_raw(b"data: ")?;
                self.write_raw(line.as_bytes())?;
                self.write_raw(b"\n")?;
            }
        }
        self.write_raw(b"\n")
    }

    /// Writes one SSE heartbeat comment (`: ping\n\n`).
    pub fn push_heartbeat(&mut self) -> Result<(), CodecError> {
        self.write_raw(b": ping\n\n")
    }

    /// Flushes the continuous compressor and returns the ready wire bytes.
    pub fn flush(&mut self) -> Result<Vec<u8>, CodecError> {
        match &mut self.inner {
            EncoderInner::Brotli(enc) => {
                enc.flush()?;
                Ok(std::mem::take(enc.get_mut()))
            }
            EncoderInner::Gzip(enc) => {
                enc.flush()?;
                Ok(std::mem::take(enc.get_mut()))
            }
            EncoderInner::Identity(buf) => Ok(std::mem::take(buf)),
        }
    }

    /// Finishes the compressed stream (emitting trailers/EOF) and returns remaining bytes.
    pub fn finish(self) -> Result<Vec<u8>, CodecError> {
        match self.inner {
            EncoderInner::Brotli(enc) => Ok(enc.into_inner()),
            EncoderInner::Gzip(enc) => Ok(enc.finish()?),
            EncoderInner::Identity(buf) => Ok(buf),
        }
    }

    fn write_raw(&mut self, bytes: &[u8]) -> Result<(), CodecError> {
        match &mut self.inner {
            EncoderInner::Brotli(enc) => enc.write_all(bytes)?,
            EncoderInner::Gzip(enc) => enc.write_all(bytes)?,
            EncoderInner::Identity(buf) => buf.extend_from_slice(bytes),
        }
        Ok(())
    }

    fn write_sanitized(&mut self, value: &str) -> Result<(), CodecError> {
        for part in value.split(['\r', '\n']) {
            self.write_raw(part.as_bytes())?;
        }
        Ok(())
    }
}
