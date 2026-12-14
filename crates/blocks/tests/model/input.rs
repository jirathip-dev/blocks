#![cfg(feature = "input")]

use blocks::input::Read;
use blocks::{
    Action, ColourField, DateField, Field, FieldValue, Fields, FromField, FromValues, Invalid, Keyboard, Misfit,
    PickerField, SecretField, SeriesHue, SignatureField, SliderField, Sometimes, TextField, TickField, TimeField,
    ToggleField, UploadField,
};
use serde_json::{json, Value};

#[derive(Debug, PartialEq, FromValues)]
struct SignUp {
    #[input(label = "Email", placeholder = "you@example.org")]
    email: String,
    #[input(slider(1, 50), label = "Seats")]
    seats: u32,
    #[input(label = "Send me updates")]
    updates: bool,
    #[input(picker, label = "Plan", options = ["free", "team"])]
    plan: String,
    note: Option<String>,
    #[input(tick, name = "ada-hours", label = "Ada Lovelace")]
    ada: Option<f64>,
    #[input(secret)]
    key: Option<String>,
    #[input(upload)]
    files: Vec<String>,
    age: Option<u8>,
}

#[derive(Debug, PartialEq, FromValues)]
struct Settings {
    #[input(slider(80, 130), label = "Text size", unit = "%")]
    size: Sometimes<u32>,
    #[input(label = "Display name")]
    name: Sometimes<Option<String>>,
}

fn values(v: Value) -> Fields {
    serde_json::from_value(v).unwrap()
}

fn sign_up(v: Value) -> Result<SignUp, Invalid> {
    SignUp::from_values(&values(v))
}

fn misfits(no: &Invalid) -> Vec<(String, Misfit)> {
    no.iter().map(|(n, m)| (n.to_string(), m.clone())).collect()
}

fn ada() -> SignUp {
    SignUp {
        email: "a@b.c".into(),
        seats: 8,
        updates: true,
        plan: "team".into(),
        note: None,
        ada: None,
        key: None,
        files: vec![],
        age: None,
    }
}

#[test]
fn fields_are_the_hand_written_form() {
    let by_hand: Vec<Field> = vec![
        TextField::new("email")
            .label("Email")
            .placeholder("you@example.org")
            .into(),
        SliderField::new("seats", 1, 50).label("Seats").into(),
        ToggleField::new("updates").label("Send me updates").into(),
        PickerField::new("plan")
            .label("Plan")
            .options(vec!["free".to_string(), "team".to_string()])
            .into(),
        TextField::new("note").into(),
        TickField::new("ada-hours").label("Ada Lovelace").into(),
        SecretField::new("key").into(),
        UploadField::new("files").into(),
        TextField::new("age").keyboard(Keyboard::Number).into(),
    ];
    assert_eq!(
        serde_json::to_value(SignUp::fields()).unwrap(),
        serde_json::to_value(by_hand).unwrap()
    );
}

#[test]
fn every_renderer_reads_to_one_struct() {
    let sent = [
        json!({"email": "a@b.c", "seats": 8, "updates": true, "plan": "team", "note": "", "ada-hours": false, "files": []}),
        json!({"email": "a@b.c", "seats": 8, "updates": true, "plan": "team"}),
        json!({"email": "a@b.c", "seats": 8.0, "updates": "on", "plan": "team", "note": null, "age": " "}),
    ];
    for v in sent {
        assert_eq!(sign_up(v.clone()), Ok(ada()), "{v}");
    }
}

#[test]
fn a_post_reads_to_the_same_struct() {
    let post = "_screen=s&_action=save&email=a%40b.c&seats=8&updates=on&plan=team&note=&ada-hours=7.5&age=41";
    let action = Action::from_form(post).unwrap();
    let want = SignUp {
        ada: Some(7.5),
        age: Some(41),
        ..ada()
    };
    assert_eq!(SignUp::from_values(&action.values), Ok(want));
    let off = Action::from_form("_screen=s&_action=save&email=a%40b.c&seats=8&plan=team").unwrap();
    assert_eq!(
        SignUp::from_values(&off.values),
        Ok(SignUp {
            updates: false,
            ..ada()
        })
    );
}

#[test]
fn every_value_type_reads_its_own_kinds() {
    let v = sign_up(json!({
        "email": "  spaced  ", "seats": "12", "updates": "true", "plan": "free",
        "note": 7, "ada-hours": "8", "key": "hunter2", "files": ["f1", "f2"], "age": "9"
    }))
    .unwrap();
    assert_eq!(v.email, "  spaced  ");
    assert_eq!(v.seats, 12);
    assert_eq!(v.note.as_deref(), Some("7"));
    assert_eq!(v.ada, Some(8.0));
    assert_eq!(v.key.as_deref(), Some("hunter2"));
    assert_eq!(v.files, ["f1", "f2"]);
    assert_eq!(v.age, Some(9));
}

fn one<T: FromField<K>, K: blocks::Sends>(sent: Value, field: &K) -> Result<T, Vec<(String, Misfit)>> {
    let values = values(sent);
    let mut r = Read::new(&values);
    r.take::<T, K>("x", field).ok_or_else(|| misfits(&r.invalid()))
}

#[test]
fn left_out_null_and_blank() {
    let text = TextField::new("x");
    let toggle = ToggleField::new("x");
    let required = vec![("x".to_string(), Misfit::Required)];
    for nothing in [json!({}), json!({"x": null}), json!({"x": ""}), json!({"x": "  "})] {
        assert_eq!(
            one::<String, _>(nothing.clone(), &text),
            Err(required.clone()),
            "{nothing}"
        );
        assert_eq!(one::<bool, _>(nothing.clone(), &toggle), Ok(false), "{nothing}");
        assert_eq!(one::<Option<String>, _>(nothing.clone(), &text), Ok(None), "{nothing}");
    }
    for nothing in [json!({"x": null}), json!({"x": ""})] {
        assert_eq!(
            one::<Sometimes<Option<String>>, _>(nothing.clone(), &text),
            Ok(Sometimes::Sent(None))
        );
        assert_eq!(
            one::<Sometimes<String>, _>(nothing.clone(), &text),
            Err(required.clone())
        );
        assert_eq!(one::<Sometimes<bool>, _>(nothing, &toggle), Ok(Sometimes::Sent(false)));
    }
    assert_eq!(one::<Sometimes<String>, _>(json!({}), &text), Ok(Sometimes::Unsent));
    assert_eq!(one::<Sometimes<bool>, _>(json!({}), &toggle), Ok(Sometimes::Unsent));
    let upload = UploadField::new("x");
    assert_eq!(one::<Vec<String>, _>(json!({"x": []}), &upload), Ok(vec![]));
    assert_eq!(
        one::<Option<String>, _>(json!({"x": false}), &TickField::new("x")),
        Ok(None)
    );
}

#[test]
fn a_live_form_reads_one_field() {
    let read = |v: Value| Settings::from_values(&values(v));
    assert_eq!(
        read(json!({"size": 110})),
        Ok(Settings {
            size: Sometimes::Sent(110),
            name: Sometimes::Unsent
        })
    );
    assert_eq!(
        read(json!({"name": ""})),
        Ok(Settings {
            size: Sometimes::Unsent,
            name: Sometimes::Sent(None)
        })
    );
    assert_eq!(
        read(json!({"name": "Ada"})),
        Ok(Settings {
            size: Sometimes::Unsent,
            name: Sometimes::Sent(Some("Ada".into()))
        })
    );
    assert_eq!(
        read(json!({"size": ""})).map_err(|e| misfits(&e)),
        Err(vec![("size".into(), Misfit::Required)])
    );
}

#[test]
fn every_misfit_is_named_in_order() {
    let no = sign_up(json!({
        "email": "  ", "seats": "7.5", "updates": 3, "plan": "gold", "ada-hours": "lots",
        "files": "f1", "age": 300
    }))
    .unwrap_err();
    let want = [
        ("email", Misfit::Required),
        ("seats", Misfit::Whole),
        ("updates", Misfit::Shape),
        ("plan", Misfit::Choice),
        ("ada-hours", Misfit::Number),
        ("files", Misfit::Shape),
        ("age", Misfit::Range),
    ];
    assert_eq!(misfits(&no), want.map(|(n, m)| (n.to_string(), m)));
    assert_eq!(
        misfits(&sign_up(json!({"email": "x", "seats": 99, "plan": "free"})).unwrap_err()),
        [("seats".to_string(), Misfit::Range)]
    );
    assert_eq!(
        no.to_string(),
        "email: required; seats: not a whole number; updates: not what this field sends; plan: not one of the \
         options; ada-hours: not a number; files: not what this field sends; age: out of range"
    );
}

#[test]
fn onto_puts_each_finding_on_its_field_and_keeps_what_was_typed() {
    let sent = json!({"email": "ada", "seats": "7.5", "updates": true, "plan": "gold", "note": "hi", "key": "hunter2", "ada-hours": "6"});
    let no = sign_up(sent.clone()).unwrap_err().say("email", "That email is taken");
    let drawn = no.onto(SignUp::fields(), "th");
    let by_name = |name: &str| drawn.iter().find(|f| f.name() == name).cloned().unwrap();
    let Field::Text(email) = by_name("email") else { panic!() };
    assert_eq!(email.value, Some(FieldValue::Text("ada".into())));
    assert_eq!(email.error.as_deref(), Some("That email is taken"));
    let Field::Slider(seats) = by_name("seats") else {
        panic!()
    };
    assert_eq!(seats.error.as_deref(), Some("ต้องเป็นจำนวนเต็ม"));
    assert_eq!(serde_json::to_value(&seats.value).unwrap(), json!(7.5));
    let Field::Toggle(updates) = by_name("updates") else {
        panic!()
    };
    assert_eq!((updates.value, updates.error), (Some(FieldValue::Flag(true)), None));
    let Field::Picker(plan) = by_name("plan") else { panic!() };
    assert_eq!((plan.value, plan.error.as_deref()), (None, Some("ไม่อยู่ในตัวเลือก")));
    let Field::Tick(tick) = by_name("ada-hours") else {
        panic!()
    };
    assert_eq!((tick.on, tick.value), (Some(true), Some(FieldValue::Text("6".into()))));
    let Field::Secret(key) = by_name("key") else { panic!() };
    assert_eq!((key.value, key.error), (None, None));
    let english = no.onto(SignUp::fields(), "en");
    assert_eq!(
        english.iter().find_map(|f| match f {
            Field::Slider(s) => s.error.clone(),
            _ => None,
        }),
        Some("not a whole number".into())
    );
}

#[test]
fn an_apps_own_finding_reads_like_a_misfit() {
    let sent = values(json!({"email": "a@b.c"}));
    let no = Invalid::of(&sent).say("email", "That email is taken");
    assert_eq!(
        misfits(&no),
        [("email".to_string(), Misfit::Other("That email is taken".into()))]
    );
}

#[test]
fn a_date_reads_an_iso_day_and_refuses_one_outside_min_and_max() {
    let day = DateField::new("x").min("2026-01-01").max("2026-12-31");
    assert_eq!(
        one::<String, _>(json!({"x": "2026-12-09"}), &day),
        Ok("2026-12-09".into())
    );
    let range = Err(vec![("x".to_string(), Misfit::Range)]);
    assert_eq!(one::<String, _>(json!({"x": "2027-01-01"}), &day), range);
    assert_eq!(one::<String, _>(json!({"x": "2025-12-31"}), &day), range);
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    for bad in [json!("9 Dec 2026"), json!("2026-02-30"), json!(20_261_209)] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &day), shape, "{bad}");
    }
    assert_eq!(one::<Option<String>, _>(json!({"x": ""}), &day), Ok(None));
    assert_eq!(one::<String, _>(json!({"x": "2026-12-09/2026-12-12"}), &day), shape);
}

#[test]
fn a_date_range_reads_an_iso_interval_in_order_inside_min_and_max() {
    let days = DateField::new("x").min("2026-01-01").max("2026-12-31").range(true);
    assert_eq!(
        one::<String, _>(json!({"x": "2026-12-09/2026-12-12"}), &days),
        Ok("2026-12-09/2026-12-12".into())
    );
    let range = Err(vec![("x".to_string(), Misfit::Range)]);
    for bad in ["2026-12-12/2026-12-09", "2026-12-30/2027-01-02"] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &days), range, "{bad}");
    }
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    for bad in ["2026-12-09", "2026-12-09/", "2026-12-09/2026-02-30"] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &days), shape, "{bad}");
    }
}

#[test]
fn a_time_reads_hhmm_and_refuses_out_of_range_off_step_or_malformed() {
    let shift = TimeField::new("x").min("08:00").max("19:00").step(15u32);
    for ok in ["08:00", "08:15", "12:30", "19:00"] {
        assert_eq!(one::<String, _>(json!({"x": ok}), &shift), Ok(ok.into()), "{ok}");
    }
    let range = Err(vec![("x".to_string(), Misfit::Range)]);
    for bad in ["07:45", "19:15", "08:07", "12:01"] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &shift), range, "{bad}");
    }
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    for bad in [
        json!("8:00"),
        json!("24:00"),
        json!("25:00"),
        json!("08:60"),
        json!("08:00:00"),
        json!("+8:00"),
        json!(800),
    ] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &shift), shape, "{bad}");
    }
    assert_eq!(one::<Option<String>, _>(json!({"x": ""}), &shift), Ok(None));
    assert_eq!(
        one::<String, _>(json!({"x": ""}), &shift),
        Err(vec![("x".to_string(), Misfit::Required)])
    );
    let any = TimeField::new("x").step(30u32);
    assert_eq!(one::<String, _>(json!({"x": "00:00"}), &any), Ok("00:00".into()));
    assert_eq!(one::<String, _>(json!({"x": "23:30"}), &any), Ok("23:30".into()));
    assert_eq!(one::<String, _>(json!({"x": "00:15"}), &any), range);
    let free = TimeField::new("x");
    assert_eq!(one::<String, _>(json!({"x": "23:59"}), &free), Ok("23:59".into()));
    let kept = Invalid::of(&values(json!({"x": "07:30"}))).onto(vec![shift.into()], "en");
    let Field::Time(ref f) = kept[0] else { panic!() };
    assert_eq!(f.value.as_deref(), Some("07:30"));
}

#[test]
fn a_colour_reads_one_of_its_palettes_hue_names() {
    let any = ColourField::new("x");
    let some = ColourField::new("x").palette(vec![SeriesHue::Teal, SeriesHue::Rose]);
    assert_eq!(one::<String, _>(json!({"x": "slate"}), &any), Ok("slate".into()));
    assert_eq!(one::<String, _>(json!({"x": "rose"}), &some), Ok("rose".into()));
    let choice = Err(vec![("x".to_string(), Misfit::Choice)]);
    for (bad, field) in [("slate", &some), ("#ff0000", &any), ("pink", &any)] {
        assert_eq!(one::<String, _>(json!({"x": bad}), field), choice, "{bad}");
    }
    assert_eq!(some.swatches(), vec![(1, "teal".to_string()), (7, "rose".to_string())]);
}

#[test]
fn a_signature_reads_its_one_png_id_and_an_empty_pad_as_none() {
    let pad = SignatureField::new("x");
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": ["png-1"]}), &pad),
        Ok(vec!["png-1".to_string()])
    );
    assert_eq!(one::<Vec<String>, _>(json!({"x": []}), &pad), Ok(vec![]));
    assert_eq!(one::<Vec<String>, _>(json!({}), &pad), Ok(vec![]));
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": "data:image/png;base64,AA"}), &pad),
        shape
    );
}

#[test]
fn a_multi_picker_reads_a_list_of_its_options_and_create_or_query_lets_new_ones_in() {
    let crew = PickerField::new("x")
        .options(vec!["Anong".into(), "Niran".into()])
        .multi(true);
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": ["Niran", "Anong"]}), &crew),
        Ok(vec!["Niran".to_string(), "Anong".to_string()])
    );
    let choice = Err(vec![("x".to_string(), Misfit::Choice)]);
    assert_eq!(one::<Vec<String>, _>(json!({"x": ["Niran", "Zed"]}), &crew), choice);
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    assert_eq!(one::<Vec<String>, _>(json!({"x": "Niran"}), &crew), shape);
    let open = crew.clone().create(true);
    assert_eq!(
        one::<Vec<String>, _>(json!({"x": ["Zed"]}), &open),
        Ok(vec!["Zed".to_string()])
    );
    let asked = PickerField::new("x").options(vec!["Anong".into()]).query("find");
    assert_eq!(one::<String, _>(json!({"x": "Ploy"}), &asked), Ok("Ploy".into()));
}

#[test]
fn a_picker_shortlists_the_options_holding_every_typed_word_and_offers_new_text_to_create() {
    let crew = PickerField::new("x")
        .options(vec!["Anong Srisuk".into(), "Niran".into(), "Ploy".into()])
        .multi(true)
        .create(true);
    let picked = vec!["Ploy".to_string()];
    assert_eq!(
        crew.shortlist("", &picked),
        (vec!["Anong Srisuk".into(), "Niran".into()], None)
    );
    assert_eq!(
        crew.shortlist("srisuk an", &picked),
        (vec!["Anong Srisuk".into()], Some("srisuk an".into()))
    );
    assert_eq!(crew.shortlist(" zed ", &picked), (vec![], Some("zed".into())));
    assert_eq!(crew.shortlist("niran", &picked).1, None);
    assert_eq!(crew.shortlist("PLOY", &picked).1, None);
    assert!(crew.searched() && !PickerField::new("x").searched());
}

#[test]
fn a_currency_field_groups_what_is_typed_and_reads_back_the_raw_number() {
    for (typed, shown) in [
        ("1234567.5", "1,234,567.5"),
        ("12,50,0", "12,500"),
        ("-9876", "-9,876"),
        ("007", "7"),
        ("0.25", "0.25"),
        (".5", "0.5"),
        ("1.2.3", "1.23"),
        ("", ""),
        ("abc", ""),
    ] {
        assert_eq!(TextField::grouped(typed), shown, "{typed}");
    }
    assert_eq!(TextField::ungrouped("1,234,567.5"), Some(1_234_567.5));
    assert_eq!(TextField::ungrouped(""), None);
    let total = TextField::new("x").currency("THB");
    assert_eq!(one::<f64, _>(json!({"x": 12500.5}), &total), Ok(12500.5));
    assert_eq!(
        one::<String, _>(json!({"x": "lots"}), &total),
        Err(vec![("x".to_string(), Misfit::Number)])
    );
}

#[test]
fn a_code_field_keeps_its_digits_with_leading_zeroes_and_reads_one_string() {
    for (typed, kept) in [
        ("482-913", "482913"),
        ("00482913", "004829"),
        ("ab12 3", "123"),
        ("", ""),
    ] {
        assert_eq!(TextField::digits(typed, 6), kept, "{typed}");
    }
    let pin = TextField::new("x").code(6);
    assert_eq!(one::<String, _>(json!({"x": "048291"}), &pin), Ok("048291".into()));
    assert_eq!(one::<Option<String>, _>(json!({"x": ""}), &pin), Ok(None));
    let shape = Err(vec![("x".to_string(), Misfit::Shape)]);
    for bad in [json!("12345"), json!("1234567"), json!("12345a"), json!(482_913)] {
        assert_eq!(one::<String, _>(json!({"x": bad}), &pin), shape, "{bad}");
    }
    let both = TextField::new("x").code(6).currency("THB");
    assert_eq!(one::<String, _>(json!({"x": "048291"}), &both), Ok("048291".into()));
    assert_eq!(one::<String, _>(json!({"x": 482_913}), &both), shape);
}
