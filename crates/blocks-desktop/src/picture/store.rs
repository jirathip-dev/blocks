use std::collections::{BTreeMap, VecDeque};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Mutex};

use egui::load::SizedTexture;
use egui::{ColorImage, Context, Id, TextureHandle, TextureOptions};

use super::{work, Fetch, Fit, Have, Pictures, Source};

const AT_ONCE: usize = 4;

#[derive(Clone, PartialEq, Eq, PartialOrd, Ord)]
pub(super) struct Key {
    pub(super) source: Source,
    pub(super) src: String,
    pub(super) fit: Fit,
}

pub(super) struct Job {
    pub(super) key: Key,
    pub(super) fetch: Fetch,
    pub(super) side: u32,
}

pub(super) struct Landed {
    pub(super) key: Key,
    pub(super) pixels: Option<ColorImage>,
}

enum Entry {
    Queued,
    Loading,
    Ready(TextureHandle),
    Failed,
}

struct Slot {
    entry: Entry,
    seen: u64,
}

struct Store {
    slots: BTreeMap<Key, Slot>,
    queue: VecDeque<Job>,
    done: (Sender<Landed>, Receiver<Landed>),
    pass: Option<u64>,
    bytes: usize,
}

fn weight(t: &TextureHandle) -> usize {
    let [w, h] = t.size();
    w.saturating_mul(h).saturating_mul(4)
}

fn store<R>(ctx: &Context, f: impl FnOnce(&mut Store) -> R) -> Option<R> {
    let shared: Arc<Mutex<Store>> = ctx.data_mut(|d| {
        d.get_temp_mut_or_insert_with(Id::NULL.with("blocks-pictures"), || {
            Arc::new(Mutex::new(Store {
                slots: BTreeMap::new(),
                queue: VecDeque::new(),
                done: channel(),
                pass: None,
                bytes: 0,
            }))
        })
        .clone()
    });
    let mut s = shared.lock().ok()?;
    Some(f(&mut s))
}

pub(super) fn have(ctx: &Context, p: &Pictures, src: &str, fit: Fit, ask: bool) -> Have {
    store(ctx, |s| s.have(ctx, p, src, fit, ask)).unwrap_or(Have::Missing)
}

pub(super) fn waiting(ctx: &Context) -> usize {
    let now = ctx.cumulative_pass_nr();
    store(ctx, |s| {
        let on = |e: &Entry| matches!(e, Entry::Queued | Entry::Loading);
        s.slots.values().filter(|v| v.seen == now && on(&v.entry)).count()
    })
    .unwrap_or_default()
}

impl Store {
    fn have(&mut self, ctx: &Context, p: &Pictures, src: &str, fit: Fit, ask: bool) -> Have {
        let now = ctx.cumulative_pass_nr();
        if self.pass != Some(now) {
            self.pass = Some(now);
            self.turn(ctx, now.saturating_sub(1), p.budget);
        }
        let key = Key {
            source: p.source,
            src: src.into(),
            fit,
        };
        if ask {
            if let Some(slot) = self.slots.get_mut(&key) {
                slot.seen = now;
            } else {
                let most = ctx.input(|i| i.max_texture_side);
                let side = u32::try_from(most).unwrap_or(u32::MAX).min(fit.side());
                self.slots.insert(
                    key.clone(),
                    Slot {
                        entry: Entry::Queued,
                        seen: now,
                    },
                );
                self.queue.push_back(Job {
                    key: key.clone(),
                    fetch: p.fetch.clone(),
                    side,
                });
                self.start(ctx);
            }
        }
        match self.slots.get(&key).map(|s| &s.entry) {
            Some(Entry::Ready(t)) => Have::Ready(SizedTexture::from_handle(t)),
            Some(Entry::Failed) => Have::Missing,
            _ => Have::Loading,
        }
    }

    fn turn(&mut self, ctx: &Context, last: u64, budget: usize) {
        while let Ok(l) = self.done.1.try_recv() {
            let Some(slot) = self.slots.get_mut(&l.key) else {
                continue;
            };
            slot.entry = match l.pixels {
                Some(pixels) => {
                    let t = ctx.load_texture(format!("picture:{}", l.key.src), pixels, TextureOptions::LINEAR);
                    self.bytes = self.bytes.saturating_add(weight(&t));
                    Entry::Ready(t)
                }
                None => Entry::Failed,
            };
        }
        self.slots
            .retain(|_, s| matches!(s.entry, Entry::Loading | Entry::Ready(_)) || s.seen >= last);
        while self.bytes > budget {
            let old = self
                .slots
                .iter()
                .filter(|(_, s)| matches!(s.entry, Entry::Ready(_)) && s.seen < last)
                .min_by_key(|(_, s)| s.seen)
                .map(|(k, _)| k.clone());
            let Some(Slot {
                entry: Entry::Ready(t), ..
            }) = old.and_then(|k| self.slots.remove(&k))
            else {
                break;
            };
            self.bytes = self.bytes.saturating_sub(weight(&t));
        }
        let slots = &self.slots;
        self.queue
            .retain(|j| slots.get(&j.key).is_some_and(|s| matches!(s.entry, Entry::Queued)));
        self.start(ctx);
    }

    fn start(&mut self, ctx: &Context) {
        let mut loading = self
            .slots
            .values()
            .filter(|s| matches!(s.entry, Entry::Loading))
            .count();
        while loading < AT_ONCE {
            let Some(job) = self.queue.pop_front() else { break };
            let Some(slot) = self.slots.get_mut(&job.key) else {
                continue;
            };
            if !matches!(slot.entry, Entry::Queued) {
                continue;
            }
            slot.entry = Entry::Loading;
            loading = loading.saturating_add(1);
            work::start(job, self.done.0.clone(), ctx.clone());
        }
    }
}
