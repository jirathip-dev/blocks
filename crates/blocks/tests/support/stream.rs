use std::path::Path;

use blocks::{diff, Block, Frame, Screen};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, PartialEq, Debug)]
pub struct Stream {
    pub start: Block,
    pub frames: Vec<Frame>,
    pub end: Block,
}

pub fn screen(blocks: Vec<Block>) -> Block {
    Block::Screen(Box::new(Screen::new().id("s").blocks(blocks)))
}

pub fn record(k: &str, start: Block, n: u16, mut step: impl FnMut(u16) -> Block) -> Stream {
    let (mut was, mut frames) = (start.clone(), vec![]);
    for i in 1..=n {
        let now = step(i);
        let rev = u64::from(i);
        frames.push(Frame {
            k: k.into(),
            from: Some(rev - 1),
            rev,
            ops: Some(diff(&was, &now)),
            screen: None,
        });
        was = now;
    }
    Stream {
        start,
        frames,
        end: was,
    }
}

pub fn played(path: &Path) -> Stream {
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

pub fn generated(path: &Path, s: &Stream) {
    let frames: Vec<String> = s
        .frames
        .iter()
        .map(|f| format!("    {}", serde_json::to_string(f).unwrap()))
        .collect();
    let want = format!(
        "{{\n  \"start\": {},\n  \"frames\": [\n{}\n  ],\n  \"end\": {}\n}}\n",
        serde_json::to_string(&s.start).unwrap(),
        frames.join(",\n"),
        serde_json::to_string(&s.end).unwrap()
    );
    if std::env::var_os("BLOCKS_GEN").is_some() {
        std::fs::write(path, &want).unwrap();
    }
    assert!(
        std::fs::read_to_string(path).unwrap() == want,
        "{} is behind: run `just gen`",
        path.display()
    );
}
