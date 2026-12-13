use std::sync::{Arc, Mutex, PoisonError, Weak};
use std::time::{Duration, Instant};

use tokio::sync::Notify;
use tokio::task::AbortHandle;

use crate::axum::AsyncScreenSource;
use crate::hub::Hub;
use crate::source::Caller;

pub(crate) struct DriverGuard<C: Caller + 'static, Src: AsyncScreenSource<Context = C>> {
    hub: Weak<Hub<C>>,
    source: Arc<Src>,
    notify: Arc<Notify>,
    abort: Mutex<Option<AbortHandle>>,
}

impl<C: Caller + 'static, Src: AsyncScreenSource<Context = C>> DriverGuard<C, Src> {
    pub(crate) fn new(hub: &Arc<Hub<C>>, source: Arc<Src>) -> Arc<Self> {
        let notify = Arc::new(Notify::new());
        let waker_notify = Arc::clone(&notify);
        hub.set_dirty_waker(Arc::new(move || waker_notify.notify_one()));

        let open_src = Arc::downgrade(&source);
        let close_src = Arc::downgrade(&source);
        hub.set_screen_hooks(
            Arc::new(move |scope, screen| {
                if let Some(src) = open_src.upgrade() {
                    src.on_open(scope, screen);
                }
            }),
            Arc::new(move |scope, screen| {
                if let Some(src) = close_src.upgrade() {
                    src.on_close(scope, screen);
                }
            }),
        );

        let guard = Arc::new(Self {
            hub: Arc::downgrade(hub),
            source,
            notify,
            abort: Mutex::new(None),
        });
        guard.ensure_started();
        guard
    }

    pub(crate) fn ensure_started(&self) {
        let mut slot = self.abort.lock().unwrap_or_else(PoisonError::into_inner);
        if slot.is_some() {
            return;
        }
        let Ok(handle) = tokio::runtime::Handle::try_current() else {
            return;
        };
        let hub = Weak::clone(&self.hub);
        let source = Arc::clone(&self.source);
        let notify = Arc::clone(&self.notify);
        let join = handle.spawn(run_driver(hub, source, notify));
        *slot = Some(join.abort_handle());
    }
}

impl<C: Caller + 'static, Src: AsyncScreenSource<Context = C>> Drop for DriverGuard<C, Src> {
    fn drop(&mut self) {
        let handle = self.abort.lock().unwrap_or_else(PoisonError::into_inner).take();
        if let Some(h) = handle {
            h.abort();
        }
    }
}

async fn run_driver<C, Src>(hub_weak: Weak<Hub<C>>, source: Arc<Src>, notify: Arc<Notify>)
where
    C: Caller + 'static,
    Src: AsyncScreenSource<Context = C>,
{
    loop {
        let Some(hub) = hub_weak.upgrade() else {
            break;
        };
        let now = Instant::now();
        let (rebuilds, mut next_due) = hub.due_rebuilds(now);
        let had_rebuilds = !rebuilds.is_empty();
        for rebuild in rebuilds {
            if let Ok(block) = source.build(&rebuild.ctx, &rebuild.screen).await {
                hub.publish(&rebuild.scope, &rebuild.screen, &block, Instant::now());
            }
        }
        if had_rebuilds {
            next_due = hub.next_due();
        }
        let sweep_cap = hub
            .config()
            .resume_ttl
            .min(hub.config().idle_shelf_ttl)
            .max(Duration::from_secs(1));
        drop(hub);

        let wait = next_due.map_or(sweep_cap, |due| due.saturating_duration_since(Instant::now()));
        if wait.is_zero() && next_due.is_some() {
            continue;
        }
        tokio::time::timeout(wait, notify.notified()).await.ok();
    }
}
