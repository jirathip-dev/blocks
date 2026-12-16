use std::collections::{BTreeMap, BTreeSet};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Instant;

use blocks_core::{Block, Frame, Hello, KeyState, MediaType, Outdated, Put, Shelf, Sync as WireSync, Synced, Why};

use crate::action::{decode_action, encode_answer, ActionResponse};
use crate::codec::Encoding;
use crate::config::Config;
use crate::error::ScreenError;
use crate::resume::{
    parse_event_id, queue_replay_if_needed, DetachedRecord, DetachedTable, Key, ResumeSource, SentLog,
};
use crate::source::{Caller, ScreenSource};
use crate::stream::{Connected, QueuedFrame, Stream, StreamRequest, StreamSlot, StreamState, WakeHook};

type ScreenHook = Arc<dyn Fn(&str, &str) + Send + Sync>;

/// A due dirty key waiting for its host to build a fresh `Block`.
pub struct Rebuild<C: Caller> {
    pub scope: String,
    pub screen: String,
    pub ctx: Arc<C>,
}

enum PlannedItem {
    Ready(KeyState),
    Build { key: Key, have: Option<u64>, gen: u64 },
}

/// Planned work returned by `Hub::sync_plan` so callers can run `build` outside the hub lock.
pub struct SyncPlan<C: Caller> {
    sid: String,
    ctx: Arc<C>,
    items: Vec<PlannedItem>,
    build_screens: Vec<String>,
    opened: Vec<(String, String)>,
    closed: Vec<(String, String)>,
}

impl<C: Caller> SyncPlan<C> {
    /// Screens that must be built before calling `Hub::sync_finish`.
    pub fn to_build(&self) -> &[String] {
        &self.build_screens
    }
}

struct LiveStream<C> {
    order: u64,
    device_id: String,
    caller: Arc<C>,
    slot: Arc<StreamSlot>,
}

struct KeyEntry<C> {
    holders: BTreeSet<String>,
    ctx: Option<Arc<C>>,
    dirty_since: Option<Instant>,
    stale: bool,
    idle_since: Option<Instant>,
    gen: u64,
}

impl<C> KeyEntry<C> {
    fn new(stale: bool, idle_since: Option<Instant>) -> Self {
        Self {
            holders: BTreeSet::new(),
            ctx: None,
            dirty_since: None,
            stale,
            idle_since,
            gen: 0,
        }
    }
}

struct HubState<C> {
    next_sid: u64,
    shelf: Shelf<Key>,
    keys: BTreeMap<Key, KeyEntry<C>>,
    live: BTreeMap<String, LiveStream<C>>,
    detached: DetachedTable,
    dirty_waker: Option<WakeHook>,
    on_open: Option<ScreenHook>,
    on_close: Option<ScreenHook>,
}

impl<C> Default for HubState<C> {
    fn default() -> Self {
        Self {
            next_sid: 1,
            shelf: Shelf::default(),
            keys: BTreeMap::new(),
            live: BTreeMap::new(),
            detached: DetachedTable::default(),
            dirty_waker: None,
            on_open: None,
            on_close: None,
        }
    }
}

#[derive(Default)]
struct Effects {
    wakes: Vec<(Arc<StreamSlot>, Option<WakeHook>)>,
    opened: Vec<(String, String)>,
    closed: Vec<(String, String)>,
    wake_dirty: bool,
    dirty_waker: Option<WakeHook>,
    on_open: Option<ScreenHook>,
    on_close: Option<ScreenHook>,
}

impl Effects {
    fn capture_hooks<C>(&mut self, state: &HubState<C>) {
        self.dirty_waker.clone_from(&state.dirty_waker);
        self.on_open.clone_from(&state.on_open);
        self.on_close.clone_from(&state.on_close);
    }

    fn run(self) {
        for (slot, waker) in self.wakes {
            slot.notify_locked(waker.as_deref());
        }
        if self.wake_dirty {
            if let Some(w) = self.dirty_waker {
                w();
            }
        }
        if let Some(hook) = self.on_open {
            for (scope, screen) in &self.opened {
                hook(scope, screen);
            }
        }
        if let Some(hook) = self.on_close {
            for (scope, screen) in &self.closed {
                hook(scope, screen);
            }
        }
    }
}

/// Shared coordinator for streams, open shelves, 50 ms batching, and resume state.
pub struct Hub<C: Caller + 'static> {
    config: Config,
    inner: Mutex<HubState<C>>,
    clock: Mutex<Option<Instant>>,
}

impl<C: Caller + 'static> Hub<C> {
    /// Creates a new `Hub` with `config`.
    pub fn new(config: Config) -> Arc<Self> {
        Arc::new(Self {
            config,
            inner: Mutex::new(HubState::default()),
            clock: Mutex::new(None),
        })
    }

    /// Returns the hub's configuration.
    pub fn config(&self) -> &Config {
        &self.config
    }

    /// Opens a new SSE stream (or resumes an existing one via `Last-Event-ID`).
    pub fn connect(
        self: &Arc<Self>,
        caller: C,
        req: StreamRequest<'_>,
        now: Instant,
    ) -> Result<Connected<C>, Outdated> {
        self.note_clock(now);
        let media = req.negotiate_media()?;
        let encoding = Encoding::negotiate(req.accept_encoding);
        let caller_arc = Arc::new(caller);
        let mut effects = Effects::default();
        let (sid, hello, resumed, slot) = self.connect_locked(&caller_arc, media, req.last_event_id, now, &mut effects);
        effects.run();
        let stream = Stream::new(sid, media, encoding, self.config.clone(), Arc::clone(self), slot, now);
        Ok(Connected {
            media,
            encoding,
            hello,
            resumed,
            stream,
        })
    }

    fn connect_locked(
        &self,
        caller: &Arc<C>,
        media: MediaType,
        last_event_id: Option<&str>,
        now: Instant,
        effects: &mut Effects,
    ) -> (String, Hello, bool, Arc<StreamSlot>) {
        let device_id = caller.device_id().to_owned();
        let max_streams = caller.max_streams().max(1);
        let mut state = self.lock_state();
        self.sweep_locked(&mut state, now);

        let order = state.next_sid;
        state.next_sid = state.next_sid.saturating_add(1);
        let sid = format!("s{order:x}");

        let resumed_from = self.take_resume_source(&mut state, &device_id, last_event_id, now, effects);
        self.evict_excess_streams(&mut state, &device_id, max_streams, effects);

        let hello = Hello {
            v: media.v,
            sid: sid.clone(),
            epoch: self.config.epoch.clone(),
            keys: self.config.max_keys_per_stream,
        };
        let (resumed, open_keys, queued) = if let Some(source) = resumed_from {
            let (keys, replay) = self.attach_resumed_keys(&mut state, &sid, caller, source, now, effects);
            (true, keys, replay)
        } else {
            (false, BTreeMap::new(), Vec::new())
        };

        let mut stream_state = StreamState::new(hello.clone(), open_keys, SentLog::default());
        let evicted = stream_state.push_all(queued, self.config.max_unsent_bytes);
        let slot = if evicted {
            for key in std::mem::take(&mut stream_state.open_keys).keys() {
                release_holder(&mut state, key, &sid, Some(now), effects);
            }
            StreamSlot::new(stream_state)
        } else {
            let slot = StreamSlot::new(stream_state);
            state.live.insert(
                sid.clone(),
                LiveStream {
                    order,
                    device_id,
                    caller: Arc::clone(caller),
                    slot: Arc::clone(&slot),
                },
            );
            slot
        };
        effects.capture_hooks(&state);
        (sid, hello, resumed, slot)
    }

    /// Synchronously applies a client `Sync` request, running `source.build` outside the hub lock.
    pub fn sync<S: ScreenSource<Context = C>>(
        &self,
        source: &S,
        ctx: &C,
        sid: &str,
        sync: WireSync,
        now: Instant,
    ) -> Option<Synced> {
        let plan = self.sync_plan(ctx, sid, sync, now)?;
        let plan_opened = plan.opened.clone();
        let plan_closed = plan.closed.clone();
        let built: Vec<_> = plan
            .build_screens
            .iter()
            .map(|s| (s.clone(), source.build(ctx, s)))
            .collect();
        let (synced, finish_opened, had_hooks) = self.sync_finish_inner(plan, built, now);
        if !had_hooks {
            for (scope, screen) in plan_opened.into_iter().chain(finish_opened) {
                source.on_open(&scope, &screen);
            }
            for (scope, screen) in plan_closed {
                source.on_close(&scope, &screen);
            }
        }
        Some(synced)
    }

    /// Synchronously rebuilds and publishes all dirty open keys whose 50 ms window has elapsed.
    pub fn flush_dirty<S: ScreenSource<Context = C>>(&self, source: &S, now: Instant) -> Option<Instant> {
        let (rebuilds, _) = self.due_rebuilds(now);
        for rebuild in rebuilds {
            if let Ok(block) = source.build(&rebuild.ctx, &rebuild.screen) {
                self.publish(&rebuild.scope, &rebuild.screen, &block, now);
            }
        }
        self.next_due()
    }

    /// Parses, executes, and encodes a `POST /action` body synchronously.
    pub fn handle_action_bytes<S: ScreenSource<Context = C>>(
        &self,
        source: &S,
        ctx: &C,
        content_type: Option<&str>,
        accept: Option<&str>,
        body: &[u8],
    ) -> ActionResponse {
        match decode_action(self.config.max_action_bytes, content_type, accept, body) {
            Ok((media, action)) => encode_answer(media, source.act(ctx, action)),
            Err(resp) => resp,
        }
    }

    /// Plans a `Sync` request under the hub lock so the caller can build missing screens without holding the lock.
    pub fn sync_plan(&self, ctx: &C, sid: &str, sync: WireSync, now: Instant) -> Option<SyncPlan<C>> {
        self.note_clock(now);
        let mut effects = Effects::default();
        let plan = {
            let mut state = self.lock_state();
            self.sweep_locked(&mut state, now);
            let live = state.live.get(sid)?;
            if live.device_id != ctx.device_id() {
                return None;
            }
            let (caller_arc, slot) = (Arc::clone(&live.caller), Arc::clone(&live.slot));
            for screen in sync.close {
                let key = Key::new(ctx.scope(&screen).into_owned(), screen);
                detach_key_from_stream(&mut state, sid, &slot, &key, now, &mut effects);
            }
            let (items, build_screens) =
                self.plan_open_keys(&mut state, ctx, sid, &caller_arc, &slot, sync.open, &mut effects);
            effects.capture_hooks(&state);
            SyncPlan {
                sid: sid.to_owned(),
                ctx: caller_arc,
                items,
                build_screens,
                opened: effects.opened.clone(),
                closed: effects.closed.clone(),
            }
        };
        effects.run();
        Some(plan)
    }

    fn plan_open_keys(
        &self,
        state: &mut HubState<C>,
        ctx: &C,
        sid: &str,
        caller: &Arc<C>,
        slot: &Arc<StreamSlot>,
        open: Vec<blocks_core::Have>,
        effects: &mut Effects,
    ) -> (Vec<PlannedItem>, Vec<String>) {
        let mut existing: BTreeSet<Key> = slot.lock_state().open_keys.keys().cloned().collect();
        let mut items = Vec::with_capacity(open.len());
        let mut build_screens = Vec::new();
        let mut build_set: BTreeSet<String> = BTreeSet::new();

        for have in open {
            let key = Key::new(ctx.scope(&have.k).into_owned(), have.k);
            if !existing.contains(&key) && existing.len() >= self.config.max_keys_per_stream {
                items.push(PlannedItem::Ready(gone_state(key.screen, 429)));
                continue;
            }
            let fresh = state.keys.get(&key).is_some_and(|e| !e.stale);
            if fresh {
                if let Ok(ks) = state.shelf.state(&key, &key.screen, have.rev) {
                    if ks.gone.is_none() {
                        attach_key_to_stream(state, sid, slot, caller, &key, ks.rev, effects);
                        existing.insert(key);
                        items.push(PlannedItem::Ready(ks));
                        continue;
                    }
                }
            }
            existing.insert(key.clone());
            if build_set.insert(key.screen.clone()) {
                build_screens.push(key.screen.clone());
            }
            let gen = state.keys.get(&key).map_or(0, |e| e.gen);
            items.push(PlannedItem::Build {
                key,
                have: have.rev,
                gen,
            });
        }
        (items, build_screens)
    }

    /// Completes a `SyncPlan` with the built screens and returns the `Synced` reply.
    pub fn sync_finish(
        &self,
        plan: SyncPlan<C>,
        built: Vec<(String, Result<Block, ScreenError>)>,
        now: Instant,
    ) -> Synced {
        let (synced, _, _) = self.sync_finish_inner(plan, built, now);
        synced
    }

    /// Returns all dirty open keys whose batch window has elapsed, plus the next earliest deadline.
    pub fn due_rebuilds(&self, now: Instant) -> (Vec<Rebuild<C>>, Option<Instant>) {
        self.note_clock(now);
        let mut state = self.lock_state();
        self.sweep_locked(&mut state, now);
        let mut due = Vec::new();
        let mut next: Option<Instant> = None;

        for (key, entry) in &mut state.keys {
            if entry.holders.is_empty() {
                continue;
            }
            let Some(since) = entry.dirty_since else {
                continue;
            };
            let due_at = since + self.config.batch_window;
            if now >= due_at {
                entry.dirty_since = None;
                entry.stale = false;
                if let Some(ctx) = entry.ctx.as_ref() {
                    due.push(Rebuild {
                        scope: key.scope.clone(),
                        screen: key.screen.clone(),
                        ctx: Arc::clone(ctx),
                    });
                }
            } else {
                next = Some(next.map_or(due_at, |prev| prev.min(due_at)));
            }
        }
        (due, next)
    }

    /// Diffs `block` against the shelf for `(scope, screen)` and fans out any change to live holders.
    pub fn publish(&self, scope: &str, screen: &str, block: &Block, now: Instant) {
        self.note_clock(now);
        let key = Key::new(scope, screen);
        let mut effects = Effects::default();

        {
            let mut state = self.lock_state();
            if !state.keys.contains_key(&key) {
                return;
            }
            let put = state.shelf.put(&key, screen, block);
            match put {
                Ok(Put::Changed(delta)) => {
                    self.fanout_delta(&mut state, &key, &delta, None, now, &mut effects);
                }
                Ok(Put::First) => {
                    self.fanout_whole(&mut state, &key, 1, block, None, now, &mut effects);
                }
                Ok(Put::Same) | Err(_) => {}
            }
            effects.capture_hooks(&state);
        }

        effects.run();
    }

    /// Marks `(scope, screen)` dirty (arming the non-resetting 50 ms window if open, or `stale` if idle).
    pub fn invalidate(&self, scope: &str, screen: &str, now: Instant) {
        self.note_clock(now);
        let key = Key::new(scope, screen);
        let mut effects = Effects::default();
        {
            let mut state = self.lock_state();
            if let Some(entry) = state.keys.get_mut(&key) {
                mark_entry_dirty(entry, now, &mut effects.wake_dirty);
            }
            effects.capture_hooks(&state);
        }
        effects.run();
    }

    /// Marks every scope holding `screen` dirty.
    pub fn invalidate_screen(&self, screen: &str, now: Instant) {
        self.invalidate_where(|_, s| s == screen, now);
    }

    /// Marks every tracked `(scope, screen)` matching `pred` dirty.
    pub fn invalidate_where(&self, pred: impl Fn(&str, &str) -> bool, now: Instant) {
        self.note_clock(now);
        let mut effects = Effects::default();
        {
            let mut state = self.lock_state();
            for (key, entry) in &mut state.keys {
                if pred(&key.scope, &key.screen) {
                    mark_entry_dirty(entry, now, &mut effects.wake_dirty);
                }
            }
            effects.capture_hooks(&state);
        }
        effects.run();
    }

    /// Lists all `(scope, screen)` keys currently held by at least one live stream.
    pub fn open_screens(&self) -> Vec<(String, String)> {
        let state = self.lock_state();
        state
            .keys
            .iter()
            .filter(|(_, entry)| !entry.holders.is_empty())
            .map(|(k, _)| (k.scope.clone(), k.screen.clone()))
            .collect()
    }

    /// Ends all live and detached streams for `device_id` with `Why::Handover`.
    pub fn handover(&self, device_id: &str) {
        self.close_device(device_id, Why::Handover);
    }

    /// Ends all live and detached streams for `device_id` with `why`.
    pub fn close_device(&self, device_id: &str, why: Why) {
        let now = self.last_clock();
        let mut effects = Effects::default();
        {
            let mut state = self.lock_state();
            state.detached.remove_device(device_id);
            let sids: Vec<String> = state
                .live
                .iter()
                .filter(|(_, live)| live.device_id == device_id)
                .map(|(sid, _)| sid.clone())
                .collect();
            for sid in sids {
                close_live_stream(&mut state, &sid, why, now, &mut effects);
            }
            effects.capture_hooks(&state);
        }
        effects.run();
    }

    /// Gracefully ends every live stream and drops all detached resume records.
    pub fn shutdown(&self) {
        let now = self.last_clock();
        let mut effects = Effects::default();
        {
            let mut state = self.lock_state();
            state.detached.clear();
            let sids: Vec<String> = state.live.keys().cloned().collect();
            for sid in sids {
                close_live_stream(&mut state, &sid, Why::Evicted, now, &mut effects);
            }
            effects.capture_hooks(&state);
        }
        effects.run();
    }

    /// Registers a wake callback invoked when an open screen transitions from clean to dirty.
    pub fn set_dirty_waker(&self, waker: WakeHook) {
        let mut state = self.lock_state();
        state.dirty_waker = Some(waker);
    }

    /// Registers lifecycle callbacks invoked outside the hub lock on `0 -> 1` and `1 -> 0` screen holder transitions.
    pub fn set_screen_hooks(&self, on_open: ScreenHook, on_close: ScreenHook) {
        let mut state = self.lock_state();
        state.on_open = Some(on_open);
        state.on_close = Some(on_close);
    }

    pub(crate) fn note_clock(&self, now: Instant) {
        let mut guard = self.clock.lock().unwrap_or_else(PoisonError::into_inner);
        *guard = Some(guard.map_or(now, |prev| prev.max(now)));
    }

    /// Returns the earliest pending batch deadline across open dirty screens, if any.
    pub fn next_due(&self) -> Option<Instant> {
        let state = self.lock_state();
        state
            .keys
            .values()
            .filter(|entry| !entry.holders.is_empty())
            .filter_map(|entry| entry.dirty_since.map(|since| since + self.config.batch_window))
            .min()
    }

    pub(crate) fn detach_stream(&self, sid: &str) {
        let now = self.last_clock();
        let mut effects = Effects::default();
        {
            let mut state = self.lock_state();
            let Some(live) = state.live.remove(sid) else {
                return;
            };
            let (was_closing, open_keys, sent_log) = live.slot.take_detached();
            for key in open_keys.keys() {
                release_holder(&mut state, key, sid, now, &mut effects);
            }
            if !was_closing {
                if let Some(detached_at) = now {
                    state.detached.insert(
                        sid.to_owned(),
                        DetachedRecord {
                            device_id: live.device_id,
                            open_keys,
                            sent_log,
                            detached_at,
                        },
                    );
                }
            }
            effects.capture_hooks(&state);
        }
        effects.run();
    }

    fn sync_finish_inner(
        &self,
        plan: SyncPlan<C>,
        built: Vec<(String, Result<Block, ScreenError>)>,
        now: Instant,
    ) -> (Synced, Vec<(String, String)>, bool) {
        self.note_clock(now);
        let built_map: BTreeMap<String, Result<Block, ScreenError>> = built.into_iter().collect();
        let mut effects = Effects::default();

        let (keys, opened_now, had_hooks) = {
            let mut state = self.lock_state();
            let mut out = Vec::with_capacity(plan.items.len());
            for item in plan.items {
                match item {
                    PlannedItem::Ready(ks) => out.push(ks),
                    PlannedItem::Build { key, have, gen } => {
                        out.push(self.apply_built_item(
                            &mut state,
                            &plan.sid,
                            &plan.ctx,
                            &key,
                            have,
                            gen,
                            built_map.get(&key.screen),
                            now,
                            &mut effects,
                        ));
                    }
                }
            }
            let had_hooks = state.on_open.is_some() || state.on_close.is_some();
            effects.capture_hooks(&state);
            (out, effects.opened.clone(), had_hooks)
        };

        effects.run();
        (Synced { keys }, opened_now, had_hooks)
    }

    fn apply_built_item(
        &self,
        state: &mut HubState<C>,
        sid: &str,
        ctx: &Arc<C>,
        key: &Key,
        have: Option<u64>,
        planned_gen: u64,
        built: Option<&Result<Block, ScreenError>>,
        now: Instant,
        effects: &mut Effects,
    ) -> KeyState {
        let Some(res) = built else {
            return gone_state(key.screen.clone(), 500);
        };
        let block = match res {
            Ok(b) => b,
            Err(err) => return gone_state(key.screen.clone(), err.status()),
        };

        let put = state.shelf.put(key, &key.screen, block);
        let entry = state
            .keys
            .entry(key.clone())
            .or_insert_with(|| KeyEntry::new(false, Some(now)));
        let concurrent_invalidation = entry.gen != planned_gen;
        if !concurrent_invalidation {
            entry.stale = false;
        }

        if let Ok(Put::Changed(delta)) = put {
            self.fanout_delta(state, key, &delta, Some(sid), now, effects);
        }

        let Ok(ks) = state.shelf.state(key, &key.screen, have) else {
            return gone_state(key.screen.clone(), 500);
        };

        if let Some(slot) = state.live.get(sid).map(|l| Arc::clone(&l.slot)) {
            if slot.can_attach(key, self.config.max_keys_per_stream) {
                attach_key_to_stream(state, sid, &slot, ctx, key, ks.rev, effects);
                if concurrent_invalidation {
                    if let Some(entry) = state.keys.get_mut(key).filter(|e| e.dirty_since.is_none()) {
                        entry.dirty_since = Some(now);
                        effects.wake_dirty = true;
                    }
                }
            } else {
                return gone_state(key.screen.clone(), 429);
            }
        } else if let Some(entry) = state.keys.get_mut(key) {
            if entry.holders.is_empty() && entry.idle_since.is_none() {
                entry.idle_since = Some(now);
            }
        }
        ks
    }

    fn take_resume_source(
        &self,
        state: &mut HubState<C>,
        device_id: &str,
        last_event_id: Option<&str>,
        now: Instant,
        effects: &mut Effects,
    ) -> Option<ResumeSource> {
        let (epoch, old_sid, last_seq) = parse_event_id(last_event_id?)?;
        if epoch != self.config.epoch {
            return None;
        }
        if let Some(rec) = state
            .detached
            .take_matching(old_sid, device_id, now, self.config.resume_ttl)
        {
            return Some(ResumeSource {
                open_keys: rec.open_keys,
                sent_log: rec.sent_log,
                last_seq,
                handed_over_sid: None,
            });
        }
        if state.live.get(old_sid)?.device_id != device_id {
            return None;
        }
        let old_live = state.live.remove(old_sid)?;
        let (open_keys, sent_log, waker) = old_live.slot.mark_closing(Why::Handover);
        effects.wakes.push((old_live.slot, waker));
        Some(ResumeSource {
            open_keys,
            sent_log,
            last_seq,
            handed_over_sid: Some(old_sid.to_owned()),
        })
    }

    fn attach_resumed_keys(
        &self,
        state: &mut HubState<C>,
        sid: &str,
        caller: &Arc<C>,
        source: ResumeSource,
        now: Instant,
        effects: &mut Effects,
    ) -> (BTreeMap<Key, Option<u64>>, Vec<QueuedFrame>) {
        let mut new_keys = BTreeMap::new();
        let mut replay = Vec::new();
        let immediate_due = now.checked_sub(self.config.batch_window).unwrap_or(now);

        for (idx, (key, base_rev)) in source.open_keys.into_iter().enumerate() {
            if idx >= self.config.max_keys_per_stream {
                if let Some(old_sid) = source.handed_over_sid.as_deref() {
                    release_holder(state, &key, old_sid, Some(now), effects);
                }
                continue;
            }
            let have_rev = source.sent_log.rev_at(&key, base_rev, source.last_seq);
            let existed = state.keys.contains_key(&key);
            let entry = state
                .keys
                .entry(key.clone())
                .or_insert_with(|| KeyEntry::new(true, None));
            let was_empty = entry.holders.is_empty();
            entry.holders.insert(sid.to_owned());
            if let Some(old_sid) = source.handed_over_sid.as_deref() {
                entry.holders.remove(old_sid);
            }
            entry.ctx = Some(Arc::clone(caller));
            entry.idle_since = None;
            if was_empty {
                effects.opened.push((key.scope.clone(), key.screen.clone()));
            }
            if entry.stale {
                entry.dirty_since = Some(immediate_due);
                effects.wake_dirty = true;
            }
            let stored_rev = if existed {
                queue_replay_if_needed(&state.shelf, &key, have_rev, &mut replay);
                have_rev
            } else {
                None
            };
            new_keys.insert(key, stored_rev);
        }
        (new_keys, replay)
    }

    fn evict_excess_streams(&self, state: &mut HubState<C>, device_id: &str, limit: usize, effects: &mut Effects) {
        let mut device_sids: Vec<(u64, String)> = state
            .live
            .iter()
            .filter(|(_, live)| live.device_id == device_id)
            .map(|(sid, live)| (live.order, sid.clone()))
            .collect();
        device_sids.sort_unstable_by_key(|(order, _)| *order);
        let to_evict = device_sids.len().saturating_add(1).saturating_sub(limit);
        let now = self.last_clock();
        for (_, sid) in device_sids.into_iter().take(to_evict) {
            close_live_stream(state, &sid, Why::Evicted, now, effects);
        }
    }

    fn fanout_delta(
        &self,
        state: &mut HubState<C>,
        key: &Key,
        delta: &blocks_core::Delta,
        skip_sid: Option<&str>,
        now: Instant,
        effects: &mut Effects,
    ) {
        self.fanout_frames(state, key, skip_sid, now, effects, || QueuedFrame::Delta {
            key: key.clone(),
            rev: delta.rev,
            frame: Arc::clone(&delta.frame),
        });
    }

    fn fanout_whole(
        &self,
        state: &mut HubState<C>,
        key: &Key,
        rev: u64,
        block: &Block,
        skip_sid: Option<&str>,
        now: Instant,
        effects: &mut Effects,
    ) {
        let frame = Frame {
            k: key.screen.clone(),
            from: None,
            rev,
            ops: None,
            screen: Some(block.clone()),
        };
        let bytes = serde_json::to_string(&frame).map_or(0, |s| s.len());
        self.fanout_frames(state, key, skip_sid, now, effects, || QueuedFrame::Built {
            key: key.clone(),
            rev,
            frame: frame.clone(),
            bytes,
        });
    }

    fn fanout_frames(
        &self,
        state: &mut HubState<C>,
        key: &Key,
        skip_sid: Option<&str>,
        now: Instant,
        effects: &mut Effects,
        make_frame: impl Fn() -> QueuedFrame,
    ) {
        let holders: Vec<String> = state
            .keys
            .get(key)
            .map_or_else(Vec::new, |e| e.holders.iter().cloned().collect());
        let mut evicted = Vec::new();
        for sid in holders {
            if skip_sid == Some(sid.as_str()) {
                continue;
            }
            if let Some(slot) = state.live.get(&sid).map(|l| Arc::clone(&l.slot)) {
                let (overflowed, waker) = {
                    let mut st = slot.lock_state();
                    let overflowed = st.push_frame(make_frame(), self.config.max_unsent_bytes);
                    (overflowed, st.waker.clone())
                };
                effects.wakes.push((slot, waker));
                if overflowed {
                    evicted.push(sid);
                }
            }
        }
        for sid in evicted {
            close_live_stream(state, &sid, Why::Evicted, Some(now), effects);
        }
    }

    fn sweep_locked(&self, state: &mut HubState<C>, now: Instant) {
        state.detached.sweep(now, self.config.resume_ttl);
        let expired: Vec<Key> = state
            .keys
            .iter()
            .filter(|(_, entry)| {
                entry.holders.is_empty()
                    && entry
                        .idle_since
                        .is_some_and(|t| now.saturating_duration_since(t) >= self.config.idle_shelf_ttl)
            })
            .map(|(k, _)| k.clone())
            .collect();
        for key in expired {
            state.keys.remove(&key);
            state.shelf.forget(&key);
        }
    }

    fn lock_state(&self) -> std::sync::MutexGuard<'_, HubState<C>> {
        self.inner.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn last_clock(&self) -> Option<Instant> {
        *self.clock.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

fn mark_entry_dirty<C>(entry: &mut KeyEntry<C>, now: Instant, wake_dirty: &mut bool) {
    entry.gen = entry.gen.wrapping_add(1);
    if entry.holders.is_empty() {
        entry.stale = true;
    } else if entry.dirty_since.is_none() {
        entry.dirty_since = Some(now);
        *wake_dirty = true;
    }
}

fn attach_key_to_stream<C>(
    state: &mut HubState<C>,
    sid: &str,
    slot: &Arc<StreamSlot>,
    caller: &Arc<C>,
    key: &Key,
    rev: Option<u64>,
    effects: &mut Effects,
) {
    if let Some(entry) = state.keys.get_mut(key) {
        let was_empty = entry.holders.is_empty();
        entry.holders.insert(sid.to_owned());
        entry.ctx = Some(Arc::clone(caller));
        entry.idle_since = None;
        if was_empty {
            effects.opened.push((key.scope.clone(), key.screen.clone()));
        }
    }
    slot.lock_state().open_keys.insert(key.clone(), rev);
}

fn detach_key_from_stream<C>(
    state: &mut HubState<C>,
    sid: &str,
    slot: &Arc<StreamSlot>,
    key: &Key,
    now: Instant,
    effects: &mut Effects,
) {
    let removed = slot.lock_state().open_keys.remove(key).is_some();
    if removed {
        release_holder(state, key, sid, Some(now), effects);
    }
}

fn release_holder<C>(state: &mut HubState<C>, key: &Key, sid: &str, now: Option<Instant>, effects: &mut Effects) {
    let Some(entry) = state.keys.get_mut(key) else {
        return;
    };
    if !entry.holders.remove(sid) || !entry.holders.is_empty() {
        return;
    }
    entry.ctx = None;
    entry.idle_since = now;
    if entry.dirty_since.take().is_some() {
        entry.stale = true;
    }
    effects.closed.push((key.scope.clone(), key.screen.clone()));
}

fn close_live_stream<C>(state: &mut HubState<C>, sid: &str, why: Why, now: Option<Instant>, effects: &mut Effects) {
    let Some(live) = state.live.remove(sid) else {
        return;
    };
    let (open_keys, _, waker) = live.slot.mark_closing(why);
    for key in open_keys.keys() {
        release_holder(state, key, sid, now, effects);
    }
    effects.wakes.push((live.slot, waker));
}

fn gone_state(k: String, code: u16) -> KeyState {
    KeyState {
        k,
        rev: None,
        ops: None,
        screen: None,
        gone: Some(code),
    }
}
