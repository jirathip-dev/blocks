use std::collections::BTreeMap;

use serde_json::{Number, Value};

use crate::expr::{eval, Expr, Lit};
use crate::kind::sample::field;
use crate::kind::{
    Act, Autosave, Block, Confirm, Field, Fields, Fit, Image, Images, Keyboard, LineItem, LineKind, PickerField,
    RowError, RowTone, Submit, TextField,
};

listed! { 22: Lines(Lines) = "lines" }

kind! {
    /// Repeating rows of fields with add and remove, running totals and a balance check; `autosave` sends the rows once after the edits settle and shows their save state; `detail` fields fold out under a row behind its chevron, edited into its values.
    pub struct Lines {
        id: Option<String>,
        name: String,
        label: Option<String>,
        action: Option<String>,
        columns: Vec<Field>,
        items: Vec<LineItem>,
        calc: Option<BTreeMap<String, Expr>>,
        sum: Option<Vec<String>>,
        balance: Option<[String; 2]>,
        scale: Option<u8>,
        min: Option<u32>,
        max: Option<u32>,
        #[serde(rename = "add")]
        adds: Option<String>,
        empty: Option<String>,
        errors: Option<Vec<RowError>>,
        submit: Option<Submit>,
        detail: Option<Vec<Field>>,
        autosave: Option<Autosave>,
    }
}

impl Fit for Lines {
    const UNFIT: Option<fn(&Self) -> Option<String>> = Some(|l| {
        l.columns
            .iter()
            .chain(l.detail.iter().flatten())
            .find_map(Field::unfit)
    });
}

impl LineItem {
    /// Whether the row is a note: text across the row, out of `calc`, `sum` and `balance`.
    #[must_use]
    pub fn is_note(&self) -> bool {
        self.kind == Some(LineKind::Note)
    }
}

impl RowError {
    /// Whether the mark holds the submit back: every tone but `warn`.
    #[must_use]
    pub fn holds(&self) -> bool {
        self.tone != Some(RowTone::Warn)
    }
}

fn plain(s: &str) -> Option<f64> {
    let t: String = s.chars().filter(|c| *c != ',' && !c.is_whitespace()).collect();
    let body = t.strip_prefix(['+', '-']).unwrap_or(&t);
    let (int, frac) = body.split_once('.').unwrap_or((body, ""));
    let digits = |p: &str| p.chars().all(|c| c.is_ascii_digit());
    (!(int.is_empty() && frac.is_empty()) && digits(int) && digits(frac)).then(|| t.parse().ok())?
}

impl Lines {
    /// A row's value in a column: `calc`'s expression over the row's values, else the value it holds.
    pub fn cell(&self, r: &LineItem, name: &str) -> Value {
        match self.calc.as_ref().and_then(|c| c.get(name)) {
            Some(e) => Self::worked(e, &r.values),
            None => r.values.get(name).cloned().unwrap_or_default(),
        }
    }

    /// `e` over a row's values, a number typed as text read as that number.
    pub fn worked(e: &Expr, values: &Fields) -> Value {
        let lit = |v: &Value| match v {
            Value::String(s) => plain(s).and_then(Number::from_f64).map_or_else(|| Lit::Str(s.clone()), Lit::Num),
            v => serde_json::from_value(v.clone()).unwrap_or_default(),
        };
        let state = values.iter().map(|(k, v)| (k.clone(), lit(v))).collect();
        serde_json::to_value(eval(e, &state)).unwrap_or_default()
    }

    /// A decimal as a whole count of minor units, rounded half up: never a float sum.
    pub fn minor(s: &str, scale: usize) -> Option<i128> {
        let t: String = s.chars().filter(|c| *c != ',' && !c.is_whitespace()).collect();
        let (neg, t) = t.strip_prefix('-').map_or((false, t.as_str()), |r| (true, r));
        let t = t.strip_prefix('+').unwrap_or(t);
        let (int, frac) = t.split_once('.').unwrap_or((t, ""));
        let digits = int.chars().chain(frac.chars());
        if (int.is_empty() && frac.is_empty()) || !digits.clone().all(|c| c.is_ascii_digit()) {
            return None;
        }
        let mut f = frac.chars();
        let mut all = String::from("0");
        all.push_str(int);
        all.extend((0..scale).map(|_| f.next().unwrap_or('0')));
        let up = f.next().is_some_and(|c| c >= '5');
        let n = all.parse::<i128>().ok()?.checked_add(i128::from(up))?;
        Some(if neg { -n } else { n })
    }

    /// Minor units as grouped money with `scale` decimals.
    pub fn money(m: i128, scale: usize) -> String {
        let d = format!("{:0>w$}", m.unsigned_abs(), w = scale + 1);
        let (int, frac) = d.split_at_checked(d.len().saturating_sub(scale)).unwrap_or((&d, ""));
        let mut out = String::from(if m < 0 { "-" } else { "" });
        for (i, c) in int.chars().enumerate() {
            if i > 0 && (int.len() - i) % 3 == 0 {
                out.push(',');
            }
            out.push(c);
        }
        if scale > 0 {
            out.push('.');
            out.push_str(frac);
        }
        out
    }

    /// What holds the submit back: `bad` lines in error, any error at all, out of balance; empty when nothing.
    pub fn hold(bad: usize, errors: bool, out: bool) -> String {
        let fix = match bad {
            0 if !errors => String::new(),
            0 => "fix the error".into(),
            1 => "fix 1 line".into(),
            n => format!("fix {n} lines"),
        };
        let even = if out { "balance the entry" } else { "" };
        let note: Vec<&str> = [fix.as_str(), even].into_iter().filter(|t| !t.is_empty()).collect();
        note.join(" and ")
    }
}

fn lines() -> Lines {
    let money =
        |name: &str, label: &str| -> Field { TextField::new(name).label(label).keyboard(Keyboard::Number).into() };
    let account: Field = PickerField::new("account")
        .label("Account")
        .options(vec![
            "6100 Rent".into(),
            "6200 Utilities".into(),
            "2100 Payables".into(),
        ])
        .into();
    let row = |id: &str, values: &[(&str, &str)]| LineItem {
        id: id.into(),
        values: values.iter().map(|(k, v)| ((*k).to_string(), (*v).into())).collect(),
        ..LineItem::default()
    };
    let rows = vec![
        row(
            "l1",
            &[("account", "6100 Rent"), ("memo", "office rent"), ("debit", "2400")],
        ),
        row(
            "l2",
            &[("account", ""), ("memo", "power and water"), ("debit", "318.40")],
        ),
        row(
            "l3",
            &[
                ("account", "2100 Payables"),
                ("memo", "landlord"),
                ("credit", "2668.50"),
            ],
        ),
    ];
    let columns = vec![
        account,
        field("memo", "Description"),
        money("debit", "Debit"),
        money("credit", "Credit"),
    ];
    let error = RowError {
        row: Some("l2".into()),
        name: Some("account".into()),
        message: "pick an account for line 2".into(),
        ..RowError::default()
    };
    Lines::new("lines", columns, rows)
        .id("journal")
        .label("journal lines")
        .action("check-journal")
        .sum(vec!["debit".to_string(), "credit".to_string()])
        .balance(["debit".to_string(), "credit".to_string()])
        .min(2_u32)
        .adds("add line")
        .errors(vec![error])
        .submit(Submit {
            label: "post entry".into(),
            action: "post-journal".into(),
            ..Submit::default()
        })
}

fn act(label: &str, action: &str) -> Act {
    Act {
        label: label.into(),
        action: Some(action.into()),
        ..Act::default()
    }
}

fn quote_items() -> Vec<LineItem> {
    let values = |pairs: &[(&str, &str)]| pairs.iter().map(|(k, v)| ((*k).to_string(), (*v).into())).collect();
    let to_note = Act {
        confirm: Some(Confirm {
            title: "Turn line 1 into a note?".into(),
            message: Some("Its quantity and price are cleared.".into()),
            ok: Some("Turn into note".into()),
            ..Confirm::default()
        }),
        ..act("Turn into note", "to-note")
    };
    let photo = Image {
        src: "media/sample.svg".into(),
        alt: Some("the desk as fitted".into()),
        ..Image::default()
    };
    let item = LineItem {
        id: "q1".into(),
        values: values(&[("item", "Oak desk"), ("qty", "2"), ("price", "380")]),
        menu: Some(vec![act("Split line", "split"), to_note]),
        blocks: Some(vec![Block::Images(Box::new(Images::new(vec![photo]).id("q1-photos")))]),
        open: Some(true),
        ..LineItem::default()
    };
    let split = LineItem {
        id: "q1a".into(),
        values: values(&[("item", "Fitting"), ("qty", "1"), ("price", "60")]),
        parent: Some("q1".into()),
        ..LineItem::default()
    };
    let note = LineItem {
        id: "q2".into(),
        values: values(&[("note", "Delivery within two weeks of the order.")]),
        kind: Some(LineKind::Note),
        menu: Some(vec![act("Turn into item", "to-item")]),
        ..LineItem::default()
    };
    vec![item, split, note]
}

fn quote() -> Lines {
    let num = |name: &str, label: &str| -> Field { TextField::new(name).label(label).keyboard(Keyboard::Number).into() };
    let floor = |name: &str| RowError {
        row: Some("q1".into()),
        name: Some(name.into()),
        tone: Some(RowTone::Warn),
        ..RowError::default()
    };
    let amount = Expr::Mul(Box::new([Expr::Get("qty".into()), Expr::Get("price".into())]));
    Lines::new(
        "items",
        vec![field("item", "Item"), num("qty", "Qty"), num("price", "Price"), field("amount", "Amount")],
        quote_items(),
    )
    .id("quotation")
    .label("quotation lines")
    .calc(BTreeMap::from([("amount".to_string(), amount)]))
    .sum(vec!["amount".to_string()])
    .adds("add line")
    .errors(vec![floor("price"), floor("amount")])
    .detail(vec![field("spec", "Specification"), field("finish", "Finish")])
    .autosave(Autosave {
        action: "save-quote".into(),
        version: Some("q3".into()),
        ..Autosave::default()
    })
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Lines(Box::new(lines())), Block::Lines(Box::new(quote()))]
}
