use std::io::Read;
use std::time::Duration;

use blocks_server::{Encoding, StreamEncoder};

fn decompress_brotli(bytes: &[u8]) -> String {
    let mut dec = brotli::Decompressor::new(bytes, 4096);
    let mut out = String::new();
    dec.read_to_string(&mut out).expect("brotli decode");
    out
}

fn decompress_gzip(bytes: &[u8]) -> String {
    let mut dec = flate2::read::GzDecoder::new(bytes);
    let mut out = String::new();
    dec.read_to_string(&mut out).expect("gzip decode");
    out
}

fn decompress_brotli_prefix(bytes: &[u8]) -> String {
    let mut dec = brotli::Decompressor::new(bytes, 4096);
    let mut out = Vec::new();
    let mut buf = [0_u8; 256];
    loop {
        match dec.read(&mut buf) {
            Ok(0) | Err(_) => break,
            Ok(n) => out.extend_from_slice(&buf[..n]),
        }
    }
    String::from_utf8(out).expect("utf8")
}

#[test]
fn encoding_negotiate_respects_rfc9110_qvalues_and_tiebreak() {
    assert_eq!(Encoding::negotiate(None), Encoding::Identity);
    assert_eq!(Encoding::negotiate(Some("")), Encoding::Identity);
    assert_eq!(Encoding::negotiate(Some("gzip, deflate, br")), Encoding::Brotli);
    assert_eq!(Encoding::negotiate(Some("BR, GZIP")), Encoding::Brotli);
    assert_eq!(Encoding::negotiate(Some("gzip, deflate")), Encoding::Gzip);
    assert_eq!(Encoding::negotiate(Some("x-gzip")), Encoding::Gzip);
    assert_eq!(Encoding::negotiate(Some("deflate")), Encoding::Identity);
    assert_eq!(Encoding::negotiate(Some("*")), Encoding::Brotli);
    assert_eq!(Encoding::negotiate(Some("br;q=0, gzip")), Encoding::Gzip);
    assert_eq!(Encoding::negotiate(Some("br;q=0, *")), Encoding::Gzip);
    assert_eq!(Encoding::negotiate(Some("br;q=0, gzip;q=0, *")), Encoding::Identity);
    assert_eq!(Encoding::negotiate(Some("gzip;q=0.8, br;q=0.5")), Encoding::Gzip);
    assert_eq!(Encoding::negotiate(Some("gzip;q=0.5, br;q=0.8")), Encoding::Brotli);
    assert_eq!(
        Encoding::negotiate(Some("identity;q=1.0, br;q=0.9")),
        Encoding::Identity
    );
    assert_eq!(Encoding::negotiate(Some("br;q=invalid, gzip")), Encoding::Gzip);

    assert_eq!(Encoding::Brotli.header_value(), Some("br"));
    assert_eq!(Encoding::Gzip.header_value(), Some("gzip"));
    assert_eq!(Encoding::Identity.header_value(), None);
}

#[test]
fn stream_encoder_identity_frames_sse_events_and_heartbeats() {
    let mut enc = StreamEncoder::new(Encoding::Identity);
    enc.push_retry(Duration::from_secs(2)).expect("retry");
    enc.push_event(Some("e1:s1:0"), Some("hello"), r#"{"v":3}"#)
        .expect("hello");
    let first = enc.flush().expect("flush");
    assert_eq!(
        String::from_utf8(first).expect("utf8"),
        "retry: 2000\nid: e1:s1:0\nevent: hello\ndata: {\"v\":3}\n\n"
    );

    enc.push_event(Some("e1:s1:1"), None, "line1\nline2").expect("frame");
    enc.push_heartbeat().expect("ping");
    let second = enc.flush().expect("flush 2");
    assert_eq!(
        String::from_utf8(second).expect("utf8"),
        "id: e1:s1:1\ndata: line1\ndata: line2\n\n: ping\n\n"
    );

    enc.push_event(None, Some("bye"), r#"{"why":"evicted"}"#).expect("bye");
    let tail = enc.finish().expect("finish");
    assert_eq!(
        String::from_utf8(tail).expect("utf8"),
        "event: bye\ndata: {\"why\":\"evicted\"}\n\n"
    );
}

#[test]
fn stream_encoder_brotli_flushes_incrementally_and_finishes_cleanly() {
    let mut enc = StreamEncoder::new(Encoding::Brotli);
    enc.push_retry(Duration::from_secs(2)).expect("retry");
    enc.push_event(Some("e1:s1:0"), Some("hello"), r#"{"v":3,"sid":"s1"}"#)
        .expect("hello");
    let chunk1 = enc.flush().expect("flush 1");
    assert!(!chunk1.is_empty(), "expected flushed brotli bytes");

    let partial1 = decompress_brotli_prefix(&chunk1);
    assert_eq!(
        partial1,
        "retry: 2000\nid: e1:s1:0\nevent: hello\ndata: {\"v\":3,\"sid\":\"s1\"}\n\n"
    );

    enc.push_event(Some("e1:s1:1"), None, r#"{"k":"/a","rev":2}"#)
        .expect("frame");
    enc.push_heartbeat().expect("ping");
    let chunk2 = enc.flush().expect("flush 2");
    assert!(!chunk2.is_empty(), "expected flushed brotli delta bytes");

    let mut wire = Vec::new();
    wire.extend_from_slice(&chunk1);
    wire.extend_from_slice(&chunk2);
    let partial2 = decompress_brotli_prefix(&wire);
    assert!(partial2.ends_with("id: e1:s1:1\ndata: {\"k\":\"/a\",\"rev\":2}\n\n: ping\n\n"));

    enc.push_event(None, Some("bye"), r#"{"why":"handover"}"#).expect("bye");
    let tail = enc.finish().expect("finish");
    wire.extend_from_slice(&tail);

    let full = decompress_brotli(&wire);
    assert_eq!(
        full,
        "retry: 2000\nid: e1:s1:0\nevent: hello\ndata: {\"v\":3,\"sid\":\"s1\"}\n\n\
         id: e1:s1:1\ndata: {\"k\":\"/a\",\"rev\":2}\n\n\
         : ping\n\n\
         event: bye\ndata: {\"why\":\"handover\"}\n\n"
    );
}

#[test]
fn stream_encoder_gzip_flushes_incrementally_and_finishes_cleanly() {
    let mut enc = StreamEncoder::new(Encoding::Gzip);
    enc.push_event(Some("e1:s1:0"), Some("hello"), r#"{"v":3}"#)
        .expect("hello");
    let chunk1 = enc.flush().expect("flush 1");
    assert!(!chunk1.is_empty(), "expected flushed gzip bytes");

    enc.push_heartbeat().expect("ping");
    let chunk2 = enc.flush().expect("flush 2");
    assert!(!chunk2.is_empty(), "expected flushed gzip heartbeat bytes");

    enc.push_event(None, Some("bye"), r#"{"why":"unpaired"}"#).expect("bye");
    let tail = enc.finish().expect("finish");

    let mut wire = Vec::new();
    wire.extend_from_slice(&chunk1);
    wire.extend_from_slice(&chunk2);
    wire.extend_from_slice(&tail);

    let full = decompress_gzip(&wire);
    assert_eq!(
        full,
        "id: e1:s1:0\nevent: hello\ndata: {\"v\":3}\n\n\
         : ping\n\n\
         event: bye\ndata: {\"why\":\"unpaired\"}\n\n"
    );
}

#[test]
fn stream_encoder_splits_cr_lf_and_crlf_data_lines() {
    let mut enc = StreamEncoder::new(Encoding::Identity);
    enc.push_event(None, None, "a\rb\r\nc\nd\r").expect("event");
    let out = String::from_utf8(enc.flush().expect("flush")).expect("utf8");
    assert_eq!(out, "data: a\ndata: b\ndata: c\ndata: d\ndata: \n\n");

    enc.push_event(None, None, "ok\revent: bye").expect("inject");
    let out2 = String::from_utf8(enc.flush().expect("flush 2")).expect("utf8");
    assert_eq!(out2, "data: ok\ndata: event: bye\n\n");
}
