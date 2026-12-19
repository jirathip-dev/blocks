use std::fs;
use std::ops::Deref;
use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::Value;

pub struct Site(PathBuf);

impl Deref for Site {
    type Target = Path;
    fn deref(&self) -> &Path {
        &self.0
    }
}

impl Drop for Site {
    fn drop(&mut self) {
        fs::remove_dir_all(&self.0).ok();
    }
}

pub fn build(name: &str) -> Site {
    let out = Site(Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("{name}-{}", std::process::id())));
    fs::remove_dir_all(&*out).ok();
    let ok = Command::new(env!("CARGO_BIN_EXE_blocks-site"))
        .arg(&*out)
        .status()
        .unwrap();
    assert!(ok.success());
    out
}

pub fn screen_of(html: &str) -> Value {
    let data = html.split("id=\"blocks-screen\"").nth(1).unwrap();
    serde_json::from_str(&data[data.find('>').unwrap() + 1..data.find("</script>").unwrap()]).unwrap()
}

pub fn block<'a>(v: &'a Value, id: &str) -> Option<&'a Value> {
    if v.get("id").and_then(Value::as_str) == Some(id) {
        return Some(v);
    }
    match v {
        Value::Object(o) => o.values().find_map(|x| block(x, id)),
        Value::Array(a) => a.iter().find_map(|x| block(x, id)),
        _ => None,
    }
}
