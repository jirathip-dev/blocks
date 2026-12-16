use std::convert::Infallible;
use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll};
use std::time::Instant;

use axum::body::{Body, Bytes};
use axum::extract::{DefaultBodyLimit, FromRequestParts, Path, Query};
use axum::http::header::{ACCEPT, ACCEPT_ENCODING, CACHE_CONTROL, CONTENT_ENCODING, CONTENT_TYPE, VARY};
use axum::http::{HeaderMap, HeaderName, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::Router;
use blocks_core::{MediaType, Sync as WireSync};
use futures_core::Stream as FuturesStream;
use serde::Deserialize;
use tokio::sync::futures::OwnedNotified;
use tokio::sync::Notify;
use tokio::time::Sleep;

use crate::action::{decode_action, encode_answer, ActionResponse};
use crate::axum::driver::DriverGuard;
use crate::axum::{AsyncScreenSource, Routes};
use crate::hub::Hub;
use crate::source::Caller;
use crate::stream::{Chunk, Stream, StreamRequest};

const LAST_EVENT_ID: HeaderName = HeaderName::from_static("last-event-id");
const X_ACCEL_BUFFERING: HeaderName = HeaderName::from_static("x-accel-buffering");
const ACTION_BODY_HEADROOM: usize = 64 * 1024;

#[derive(Deserialize)]
struct StreamQuery {
    v: Option<u8>,
}

pub(crate) fn build_router<S, Src, C>(hub: Arc<Hub<C>>, source: Arc<Src>, routes: Routes) -> Router<S>
where
    S: Clone + Send + Sync + 'static,
    C: Caller + FromRequestParts<S> + 'static,
    Src: AsyncScreenSource<Context = C>,
{
    let driver = DriverGuard::new(&hub, Arc::clone(&source));
    let action_limit = hub.config().max_action_bytes.saturating_add(ACTION_BODY_HEADROOM);

    let stream_hub = Arc::clone(&hub);
    let stream_driver = Arc::clone(&driver);
    let stream_handler = move |caller: C, Query(q): Query<StreamQuery>, headers: HeaderMap| async move {
        stream_driver.ensure_started();
        handle_stream(&stream_hub, caller, q.v, &headers)
    };

    let sync_hub = Arc::clone(&hub);
    let sync_source = Arc::clone(&source);
    let sync_driver = Arc::clone(&driver);
    let sync_handler = move |caller: C, Path(sid): Path<String>, headers: HeaderMap, body: Bytes| async move {
        sync_driver.ensure_started();
        handle_sync(&sync_hub, sync_source.as_ref(), &caller, &sid, &headers, &body).await
    };

    let action_hub = hub;
    let action_source = source;
    let action_driver = driver;
    let action_handler = move |caller: C, headers: HeaderMap, body: Bytes| async move {
        action_driver.ensure_started();
        handle_action(&action_hub, action_source.as_ref(), &caller, &headers, &body).await
    };

    Router::new()
        .route(routes.stream, get(stream_handler))
        .route(routes.sync, post(sync_handler))
        .route(
            routes.action,
            post(action_handler).layer(DefaultBodyLimit::max(action_limit)),
        )
}

fn handle_stream<C: Caller + 'static>(
    hub: &Arc<Hub<C>>,
    caller: C,
    query_v: Option<u8>,
    headers: &HeaderMap,
) -> Response {
    let req = StreamRequest {
        accept: header_str(headers, &ACCEPT),
        query_v,
        accept_encoding: header_str(headers, &ACCEPT_ENCODING),
        last_event_id: header_str(headers, &LAST_EVENT_ID),
    };
    let conn = match hub.connect(caller, req, Instant::now()) {
        Ok(c) => c,
        Err(outdated) => return (StatusCode::NOT_ACCEPTABLE, outdated.to_string()).into_response(),
    };

    let sse = SseBodyStream::new(conn.stream);
    let mut builder = Response::builder()
        .status(StatusCode::OK)
        .header(
            CONTENT_TYPE,
            HeaderValue::from_static("text/event-stream; charset=utf-8"),
        )
        .header(CACHE_CONTROL, HeaderValue::from_static("no-store"))
        .header(X_ACCEL_BUFFERING, HeaderValue::from_static("no"))
        .header(VARY, HeaderValue::from_static("Accept-Encoding"));

    if let Some(enc) = conn.encoding.header_value() {
        builder = builder.header(CONTENT_ENCODING, HeaderValue::from_static(enc));
    }

    builder
        .body(Body::from_stream(sse))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

async fn handle_sync<C, Src>(
    hub: &Hub<C>,
    source: &Src,
    caller: &C,
    sid: &str,
    headers: &HeaderMap,
    body: &[u8],
) -> Response
where
    C: Caller + 'static,
    Src: AsyncScreenSource<Context = C>,
{
    let media = match MediaType::pick(header_str(headers, &ACCEPT).unwrap_or_default()) {
        Ok(m) => m,
        Err(outdated) => return (StatusCode::NOT_ACCEPTABLE, outdated.to_string()).into_response(),
    };
    let Ok(sync) = serde_json::from_slice::<WireSync>(body) else {
        return (StatusCode::BAD_REQUEST, "invalid Sync payload").into_response();
    };
    let Some(plan) = hub.sync_plan(caller, sid, sync, Instant::now()) else {
        return StatusCode::NOT_FOUND.into_response();
    };

    let mut built = Vec::with_capacity(plan.to_build().len());
    for screen in plan.to_build() {
        built.push((screen.clone(), source.build(caller, screen).await));
    }
    let synced = hub.sync_finish(plan, built, Instant::now());

    match media.write(&synced) {
        Ok(bytes) => build_raw_response(StatusCode::OK, &media.to_string(), bytes),
        Err(err) => (StatusCode::INTERNAL_SERVER_ERROR, err.to_string()).into_response(),
    }
}

async fn handle_action<C, Src>(hub: &Hub<C>, source: &Src, caller: &C, headers: &HeaderMap, body: &[u8]) -> Response
where
    C: Caller + 'static,
    Src: AsyncScreenSource<Context = C>,
{
    let content_type = header_str(headers, &CONTENT_TYPE);
    let accept = header_str(headers, &ACCEPT);
    let resp = match decode_action(hub.config().max_action_bytes, content_type, accept, body) {
        Ok((media, action)) => encode_answer(media, source.act(caller, action).await),
        Err(err_resp) => err_resp,
    };
    action_to_response(resp)
}

fn action_to_response(resp: ActionResponse) -> Response {
    let status = StatusCode::from_u16(resp.status).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
    build_raw_response(status, &resp.content_type, resp.body)
}

fn build_raw_response(status: StatusCode, content_type: &str, body: Vec<u8>) -> Response {
    let mut builder = Response::builder().status(status);
    if let Ok(val) = HeaderValue::from_str(content_type) {
        builder = builder.header(CONTENT_TYPE, val);
    }
    builder
        .body(Body::from(body))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

fn header_str<'a>(headers: &'a HeaderMap, name: &HeaderName) -> Option<&'a str> {
    headers.get(name).and_then(|v| v.to_str().ok())
}

struct SseBodyStream<C: Caller + 'static> {
    stream: Stream<C>,
    notify: Arc<Notify>,
    notified: Option<Pin<Box<OwnedNotified>>>,
    sleep: Option<Pin<Box<Sleep>>>,
    sleep_deadline: Option<Instant>,
    done: bool,
}

impl<C: Caller + 'static> SseBodyStream<C> {
    fn new(mut stream: Stream<C>) -> Self {
        let notify = Arc::new(Notify::new());
        let waker_notify = Arc::clone(&notify);
        stream.set_waker(Arc::new(move || waker_notify.notify_one()));
        Self {
            stream,
            notify,
            notified: None,
            sleep: None,
            sleep_deadline: None,
            done: false,
        }
    }

    fn finish_chunk(&mut self, chunk: Chunk) -> Option<Poll<Option<Result<Bytes, Infallible>>>> {
        match chunk {
            Chunk::Bytes(bytes) => {
                self.sleep = None;
                self.sleep_deadline = None;
                Some(Poll::Ready(Some(Ok(Bytes::from(bytes)))))
            }
            Chunk::End(bytes) => {
                self.done = true;
                self.notified = None;
                self.sleep = None;
                self.sleep_deadline = None;
                if bytes.is_empty() {
                    Some(Poll::Ready(None))
                } else {
                    Some(Poll::Ready(Some(Ok(Bytes::from(bytes)))))
                }
            }
            Chunk::Wait(_) => None,
        }
    }
}

impl<C: Caller + 'static> FuturesStream for SseBodyStream<C> {
    type Item = Result<Bytes, Infallible>;

    fn poll_next(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<Self::Item>> {
        let this = self.get_mut();
        loop {
            if this.done {
                return Poll::Ready(None);
            }
            let first = this.stream.poll_chunk(Instant::now());
            if let Some(ready) = this.finish_chunk(first) {
                return ready;
            }

            let fut = this
                .notified
                .get_or_insert_with(|| Box::pin(Arc::clone(&this.notify).notified_owned()));
            if fut.as_mut().poll(cx).is_ready() {
                this.notified = None;
                continue;
            }

            let second = this.stream.poll_chunk(Instant::now());
            let Chunk::Wait(deadline) = second else {
                if let Some(ready) = this.finish_chunk(second) {
                    return ready;
                }
                continue;
            };

            if this.sleep_deadline != Some(deadline) {
                this.sleep = Some(Box::pin(tokio::time::sleep_until(tokio::time::Instant::from_std(
                    deadline,
                ))));
                this.sleep_deadline = Some(deadline);
            }
            if let Some(sleep) = this.sleep.as_mut() {
                if sleep.as_mut().poll(cx).is_ready() {
                    this.sleep = None;
                    this.sleep_deadline = None;
                    continue;
                }
            }
            return Poll::Pending;
        }
    }
}
