use serde::{Deserialize, Serialize};

use crate::expr::Expr;

mod cascader;
mod changed;
mod colour;
mod date;
mod number;
mod other;
mod picker;
mod scan;
mod search;
mod secret;
mod signature;
mod slider;
mod text;
mod tick;
mod time;
mod toggle;
mod upload;

pub use cascader::{CascaderField, CascaderOption, CascaderPath};
pub use colour::ColourField;
pub use date::{CustomPreset, DateField, DatePreset, DatePresetToken};
pub use number::NumberField;
pub use other::OtherField;
#[doc(hidden)]
pub use picker::{picker_searched, segments};
pub use picker::{PickerField, PickerLook};
pub use scan::ScanField;
pub use search::SearchField;
pub use secret::SecretField;
pub use signature::SignatureField;
pub use slider::{Num, SliderField};
pub use text::{TextField, TextPreview};
pub use tick::TickField;
pub use time::TimeField;
pub use toggle::{ToggleField, ToggleLook};
pub use upload::{Accept, FileRef, Ghost, UploadField, UploadStyle};

/// One word a field draws itself: its key, then English and Thai.
pub type Word = (&'static str, &'static str, &'static str);

const ROW_WORDS: &[Word] = &[
    ("was", "was", "เดิม"),
    ("changed", "changed", "เปลี่ยนแล้ว"),
    ("default", "default", "ค่าเริ่มต้น"),
    ("and", " and ", " และ "),
    ("more", " and {n} more", " และอีก {n} คน"),
    ("unread", "{n} unread", "ยังไม่อ่าน {n}"),
    ("dot", "Unread", "ยังไม่อ่าน"),
    ("asks", ", needs you", " ต้องการคุณ"),
    ("copy", "Copy", "คัดลอก"),
    ("copied", "Copied", "คัดลอกแล้ว"),
    ("reveal", "Show", "แสดง"),
    ("conceal", "Hide", "ซ่อน"),
];

fields! {
    Text(TextField) = "text",
    Toggle(ToggleField) = "toggle",
    Picker(PickerField) = "picker",
    Secret(SecretField) = "secret",
    Search(SearchField) = "search",
    Upload(UploadField) = "upload",
    Scan(ScanField) = "scan",
    Slider(SliderField) = "slider",
    Tick(TickField) = "tick",
    Date(DateField) = "date",
    Time(TimeField) = "time",
    Colour(ColourField) = "colour",
    Signature(SignatureField) = "signature",
    Number(NumberField) = "number",
    Cascader(CascaderField) = "cascader",
}
