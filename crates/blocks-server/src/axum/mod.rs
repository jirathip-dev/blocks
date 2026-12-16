mod driver;
mod routes;

use std::future::Future;
use std::sync::Arc;

use axum::extract::FromRequestParts;
use axum::Router;
use blocks_core::{Action, Answer, Block};

use crate::error::{ActionError, ScreenError};
use crate::hub::Hub;
use crate::source::{Caller, ScreenSource};

/// Async screen builder and action handler for axum callers.
pub trait AsyncScreenSource: Send + Sync + 'static {
    type Context: Caller + 'static;

    fn build(&self, ctx: &Self::Context, screen: &str) -> impl Future<Output = Result<Block, ScreenError>> + Send;

    fn act(&self, ctx: &Self::Context, action: Action) -> impl Future<Output = Result<Answer, ActionError>> + Send;

    fn on_open(&self, _scope: &str, _screen: &str) {}

    fn on_close(&self, _scope: &str, _screen: &str) {}
}

/// Runs any sync `ScreenSource` on `tokio::task::spawn_blocking`.
pub struct SyncSource<S>(pub Arc<S>);

impl<S> AsyncScreenSource for SyncSource<S>
where
    S: ScreenSource + 'static,
    S::Context: Clone + 'static,
{
    type Context = S::Context;

    async fn build(&self, ctx: &Self::Context, screen: &str) -> Result<Block, ScreenError> {
        let source = Arc::clone(&self.0);
        let ctx = ctx.clone();
        let screen = screen.to_owned();
        tokio::task::spawn_blocking(move || source.build(&ctx, &screen))
            .await
            .map_err(|e| ScreenError::Internal(e.to_string()))?
    }

    async fn act(&self, ctx: &Self::Context, action: Action) -> Result<Answer, ActionError> {
        let source = Arc::clone(&self.0);
        let ctx = ctx.clone();
        tokio::task::spawn_blocking(move || source.act(&ctx, action))
            .await
            .map_err(|e| ActionError::Internal(e.to_string()))?
    }

    fn on_open(&self, scope: &str, screen: &str) {
        self.0.on_open(scope, screen);
    }

    fn on_close(&self, scope: &str, screen: &str) {
        self.0.on_close(scope, screen);
    }
}

/// Paths mounted by `router`. Defaults: `"/stream"`, `"/stream/{sid}"`, `"/action"`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Routes {
    pub stream: &'static str,
    pub sync: &'static str,
    pub action: &'static str,
}

impl Default for Routes {
    fn default() -> Self {
        Self {
            stream: "/stream",
            sync: "/stream/{sid}",
            action: "/action",
        }
    }
}

/// Ready-made axum router serving compressed SSE streams, key sync, and actions, with a drop-guarded batching driver.
pub fn router<S, Src, C>(hub: Arc<Hub<C>>, source: Arc<Src>, routes: Routes) -> Router<S>
where
    S: Clone + Send + Sync + 'static,
    C: Caller + FromRequestParts<S> + 'static,
    Src: AsyncScreenSource<Context = C>,
{
    routes::build_router(hub, source, routes)
}
