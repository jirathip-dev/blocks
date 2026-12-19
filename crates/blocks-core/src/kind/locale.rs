use serde::{Deserialize, Serialize};

words!(Lang { En, Th });
words!(Era { Ce, Be });

wire! {
    /// A screen's language, era and today: the words a field draws, the years it shows, the day it marks.
    pub struct Locale {
        lang: Option<Lang>,
        era: Option<Era>,
        today: Option<String>,
    }
}

pub(crate) const KIND_WORDS: &[super::Word] = &[
    ("pin", "pin", "ปักหมุด"),
    ("unpin", "unpin", "เลิกปักหมุด"),
    ("pinSide", "pin sidebar", "ปักหมุดแถบข้าง"),
    ("unpinSide", "unpin sidebar", "เลิกปักหมุดแถบข้าง"),
    ("into", "into", "ลงกลุ่ม"),
    ("intoGroup", "Into group", "ลงกลุ่ม"),
    ("columns", "columns", "คอลัมน์"),
    ("density", "density", "ความหนาแน่น"),
    ("densityAt", "density · {d}", "ความหนาแน่น · {d}"),
    ("rowDensity", "Row density", "ความหนาแน่นของแถว"),
    ("compact", "Compact", "กระชับ"),
    ("densityDefault", "Default", "ค่าเริ่มต้น"),
    ("comfortable", "Comfortable", "โปร่ง"),
    ("colsHidden", "columns · {n} hidden", "คอลัมน์ · ซ่อน {n}"),
    ("row1", "{n} row", "{n} แถว"),
    ("rowsN", "{n} rows", "{n} แถว"),
    ("rowsOf", "{n} of {m} rows", "{n} จาก {m} แถว"),
    ("sort", "sort", "เรียง"),
    ("sortLabel", "Sort", "เรียง"),
    ("asSent", "as sent", "ตามเดิม"),
    ("sortSent", "sort: as sent", "เรียง: ตามเดิม"),
    ("sortBy", "sort: {col} {dir}", "เรียง: {col} {dir}"),
    ("selected", "{n} selected", "เลือกแล้ว {n}"),
    ("export", "export", "ส่งออก"),
    ("exportSel", "{n} selected rows", "แถวที่เลือก {n} แถว"),
    ("exportAll", "{n} rows, as sorted and shown", "{n} แถว ตามที่เรียงและแสดง"),
    ("filter", "filter", "กรอง"),
    ("total", "Total", "รวม"),
    ("dismissNamed", "Dismiss {title}", "ปิด {title}"),
    ("turnEdit", "Edit", "แก้ไข"),
    ("turnDone", "Done", "เสร็จสิ้น"),
    ("numpad", "Number pad", "แป้นตัวเลข"),
    ("padMinus", "Minus", "เครื่องหมายลบ"),
    ("padPoint", "Decimal point", "จุดทศนิยม"),
    ("padUndo", "Undo", "เลิกทำ"),
    ("padNext", "Next", "ถัดไป"),
    ("unavailable", "{label}, unavailable", "{label}, ไม่พร้อมใช้งาน"),
];

impl Locale {
    /// The field word `key` in this locale's language: Thai for `th`, else English.
    pub fn word(&self, key: &str) -> &'static str {
        let mut all = super::Field::WORDS.iter().flat_map(|ws| ws.iter());
        all.find(|w| w.0 == key)
            .map_or("", |(_, en, th)| if self.lang == Some(Lang::Th) { th } else { en })
    }
}
