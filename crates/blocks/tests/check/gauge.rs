use blocks::{Block, Built, Fault, Gauge, GaugeMark, GaugeSide, Screen};

fn mark(label: &str, at: u8) -> GaugeMark {
    GaugeMark {
        label: label.into(),
        at,
    }
}

fn side(label: &str, value: Option<u8>) -> GaugeSide {
    GaugeSide {
        label: label.into(),
        value,
        ..GaugeSide::default()
    }
}

fn ready() -> Gauge {
    Gauge::new("Send-o-meter")
        .id("ready")
        .marks(vec![mark("REST", 10), mark("TRAIN", 40), mark("SEND", 75)])
}

fn faults(g: Gauge) -> Vec<Fault> {
    Built::of(&Screen::new().id("s").blocks(vec![Block::Gauge(Box::new(g))])).check(&[])
}

#[test]
fn the_current_mark_is_the_highest_the_value_has_reached() {
    let at = |v: u8| ready().value(v).mark().map(|m| m.label.clone());
    assert_eq!(at(5), None);
    assert_eq!(at(40).as_deref(), Some("TRAIN"));
    assert_eq!(at(74).as_deref(), Some("TRAIN"));
    assert_eq!(at(100).as_deref(), Some("SEND"));
    assert_eq!(ready().mark(), None);
}

#[test]
fn the_face_reads_its_number_and_mark_and_a_dash_with_no_value() {
    let g = ready().value(82);
    assert_eq!(
        (g.number(), g.reading(), g.fraction()),
        ("82".into(), Some("82, SEND".into()), Some(0.82))
    );
    assert_eq!(
        (ready().number(), ready().reading(), ready().fraction()),
        ("–".into(), None, None)
    );
    assert_eq!(ready().value(5).reading().as_deref(), Some("5"));
}

#[test]
fn each_unfit_gauge_is_a_shape_fault_with_its_reason() {
    let six: Vec<GaugeMark> = (0..6u8).map(|i| mark("M", i * 10)).collect();
    let four: Vec<GaugeSide> = (0..4).map(|_| side("S", None)).collect();
    for (g, says) in [
        (ready().value(150), "a value of 150: a gauge runs 0 to 100"),
        (
            ready().sides(vec![side("HRV", Some(101))]),
            "a value of 101: a gauge runs 0 to 100",
        ),
        (
            Gauge::new("G").marks(vec![mark("A", 0), mark("B", 120)]),
            "a value of 120: a gauge runs 0 to 100",
        ),
        (
            Gauge::new("G").marks(vec![mark("REST", 40), mark("TRAIN", 40)]),
            "TRAIN at 40 is not above REST at 40: marks rise",
        ),
        (Gauge::new("G").marks(vec![mark("", 0)]), "a mark with no label"),
        (
            Gauge::new("G").sides(vec![side("", None)]),
            "a side gauge with no label",
        ),
        (Gauge::new("G").marks(six), "6 marks: at most 5"),
        (Gauge::new("G").sides(four), "4 side gauges: at most 3"),
    ] {
        assert_eq!(g.unfit().as_deref(), Some(says));
        let why = faults(g).into_iter().find_map(|f| match f {
            Fault::Shape { kind, why } if kind == "gauge" => Some(why),
            _ => None,
        });
        assert_eq!(why.as_deref(), Some(says));
    }
}

#[test]
fn the_samples_pass_the_check() {
    let all: Vec<Block> = blocks::samples()
        .into_iter()
        .filter(|(k, _)| *k == "gauge")
        .map(|(_, b)| b)
        .collect();
    assert_eq!(all.len(), 3);
    assert_eq!(Built::of(&Screen::new().id("s").blocks(all)).check(&[]), vec![]);
}

#[test]
fn an_older_client_reads_the_title_over_the_reading_and_each_side() {
    let sides = vec![
        GaugeSide {
            text: Some("64 ms".into()),
            sub: Some("+6".into()),
            ..side("HRV", Some(72))
        },
        side("Sleep", None),
    ];
    let f = ready().value(82).sides(sides.clone()).fallback();
    assert_eq!(f.title, "Send-o-meter");
    assert_eq!(f.subtitle.as_deref(), Some("82, SEND · HRV 64 ms, +6 · Sleep –"));
    let none = ready().sides(sides).empty("Allow Apple Health").fallback();
    assert_eq!(
        none.subtitle.as_deref(),
        Some("Allow Apple Health · HRV 64 ms, +6 · Sleep –")
    );
}
