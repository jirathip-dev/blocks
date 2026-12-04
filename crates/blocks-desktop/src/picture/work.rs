use std::sync::mpsc::Sender;
use std::thread;

use egui::Context;

use super::decode::decode;
use super::store::{Job, Landed};

struct Guard {
    landed: Option<Landed>,
    done: Sender<Landed>,
    ctx: Context,
}

impl Drop for Guard {
    fn drop(&mut self) {
        if let Some(l) = self.landed.take() {
            if self.done.send(l).is_ok() {
                self.ctx.request_repaint();
            }
        }
    }
}

pub(super) fn start(job: Job, done: Sender<Landed>, ctx: Context) {
    let Job { key, fetch, side } = job;
    let mut guard = Guard {
        landed: Some(Landed { key, pixels: None }),
        done,
        ctx,
    };
    let work = move || {
        let src = guard.landed.as_ref().map(|l| l.key.src.clone()).unwrap_or_default();
        let pixels = fetch(&src).and_then(|bytes| decode(&bytes, side));
        if let Some(l) = guard.landed.as_mut() {
            l.pixels = pixels;
        }
    };
    let spawned = thread::Builder::new().name("blocks-picture".into()).spawn(work);
    drop(spawned);
}
