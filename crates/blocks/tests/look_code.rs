use std::collections::BTreeMap;

use blocks::theme::{
    Backdrop, Buttons, CodeError, Corners, Current, Easing, Figures, Fills, Frames, LabelCase, LabelRole, LookCode,
    Marks, Scale, SchemeName, Sections, Sizes, Style, StyleLabel, Surface, TypeDesign,
};

const FIVE: [(&str, &str); 5] = [
    ("default", "1adp0n3~DAAADwAAEgAAHgAA"),
    ("paper", "171kx6q~BQAA.paper"),
    ("terminal", "186s24~BAMvLyAAEAJbIAIgXQ.terminal"),
    ("playful", "1a61vv0.playful"),
    ("clean", "1dcqgni~DAAADwAAEgAAHgAA.clean"),
];
const ALL_ROLES: &str =
    "11u0yw~AAFbAAQD4oC5A-KAuggBWwPigLoJA-KAuQANAVsD4oC6EQPigLkD4oC6EgFbABYD4oC5A-KAuhoBWwPigLobA-KAuQAfAVsD4oC6.swag-1";

fn plain() -> Style {
    "101yx6".parse::<LookCode>().unwrap().style().clone()
}

fn round(style: &Style) {
    let look = LookCode::new(style.clone(), None).unwrap();
    let back: LookCode = look.to_string().parse().unwrap();
    assert_eq!(back.style(), style, "{look}");
    assert_eq!(back, look);
}

#[test]
fn the_five_site_looks_have_the_pinned_codes_and_decode_to_their_style() {
    let file: serde_json::Value = serde_json::from_str(include_str!("../../../site/looks.json")).unwrap();
    for (name, want) in FIVE {
        let style: Style = serde_json::from_value(file[name]["style"].clone()).unwrap();
        let scheme = (name != "default").then(|| SchemeName::new(name).unwrap());
        let look = LookCode::new(style.clone(), scheme).unwrap();
        assert_eq!(look.to_string(), want);
        let back: LookCode = want.parse().unwrap();
        assert_eq!(back.style(), &style);
        assert_eq!(
            back.scheme().map(SchemeName::as_str),
            (name != "default").then_some(name)
        );
    }
}

fn each<T: Copy>(all: &[T], set: fn(&mut Style, T)) {
    for v in all {
        let mut style = plain();
        set(&mut style, *v);
        round(&style);
    }
}

#[test]
fn each_enum_axis_round_trips_every_value() {
    each(TypeDesign::ALL, |s, v| s.type_ = v);
    each(Easing::ALL, |s, v| s.easing = v);
    each(Surface::ALL, |s, v| s.surface = v);
    each(Fills::ALL, |s, v| s.fills = v);
    each(Buttons::ALL, |s, v| s.buttons = v);
    each(Marks::ALL, |s, v| s.marks = v);
    each(Sections::ALL, |s, v| s.sections = v);
    each(Figures::ALL, |s, v| s.figures = v);
    each(Backdrop::ALL, |s, v| s.page = v);
    each(Current::ALL, |s, v| s.current = v);
    each(Frames::ALL, |s, v| s.frames = v);
    each(Corners::ALL, |s, v| s.corners = v);
    each(Sizes::ALL, |s, v| s.sizes = v);
}

#[test]
fn space_radius_and_motion_round_trip_each_quarter_step_and_name_the_axis_off_one() {
    let base = plain();
    for i in 0..=16 {
        let s = Scale::try_from(f64::from(i) / 4.0).unwrap();
        round(&Style {
            space: s,
            ..base.clone()
        });
        round(&Style {
            radius: s,
            ..base.clone()
        });
        round(&Style {
            motion: s,
            ..base.clone()
        });
    }
    let off = Scale::try_from(1.1).unwrap();
    let err = |s: Style| LookCode::new(s, None).unwrap_err();
    assert_eq!(
        err(Style {
            space: off,
            ..base.clone()
        }),
        CodeError::OffStep("space")
    );
    assert_eq!(
        err(Style {
            radius: off,
            ..base.clone()
        }),
        CodeError::OffStep("radius")
    );
    assert_eq!(err(Style { motion: off, ..base }), CodeError::OffStep("motion"));
}

#[test]
fn labels_on_every_role_with_a_multi_byte_affix_round_trip_to_the_pinned_code() {
    let labels: BTreeMap<LabelRole, StyleLabel> = LabelRole::ALL
        .iter()
        .enumerate()
        .map(|(i, r)| {
            let label = StyleLabel {
                prefix: (if i % 2 == 1 { "‹" } else { "[" }).to_string().try_into().unwrap(),
                suffix: (if i % 3 == 0 { "" } else { "›" }).to_string().try_into().unwrap(),
                case: LabelCase::ALL[i % 3],
            };
            (*r, label)
        })
        .collect();
    let style = Style {
        type_: TypeDesign::Serif,
        space: Scale::try_from(4.0).unwrap(),
        radius: Scale::try_from(0.25).unwrap(),
        motion: Scale::try_from(0.0).unwrap(),
        easing: Easing::Bouncy,
        surface: Surface::Glass,
        fills: Fills::Solid,
        buttons: Buttons::Filled,
        marks: Marks::Text,
        sections: Sections::Quiet,
        labels,
        ..plain()
    };
    let look = LookCode::new(style.clone(), Some(SchemeName::new("swag-1").unwrap())).unwrap();
    assert_eq!(look.to_string(), ALL_ROLES);
    let back: LookCode = ALL_ROLES.parse().unwrap();
    assert_eq!(back.style(), &style);
}

#[test]
fn a_bad_code_is_refused_with_why() {
    let err = |c: &str| c.parse::<LookCode>().unwrap_err();
    assert_eq!(err("hello"), CodeError::NotACode);
    assert_eq!(err("101yx"), CodeError::NotACode);
    assert_eq!(err("101YX6"), CodeError::NotACode);
    assert_eq!(err("101yx6~"), CodeError::NotACode);
    assert_eq!(err("901yx6"), CodeError::Version('9'));
    assert_eq!(err("2zzzzz"), CodeError::Version('2'));
    assert_eq!(err("1zzzzzz"), CodeError::Newer);
    assert_eq!(err("101yx6.default"), CodeError::Scheme);
    assert_eq!(err("101yx6.Paper"), CodeError::Scheme);
    assert_eq!(err("101yx6.-x"), CodeError::Scheme);
    assert_eq!(err("101yx6~_w"), CodeError::Labels);
    assert_eq!(err("101yx6~AAFh"), CodeError::Labels);
    assert_eq!(err("101yx6~BQAB"), CodeError::Labels);
    assert_eq!(CodeError::Version('9').to_string(), "version 9: this reader takes 1");
    assert_eq!(
        CodeError::Newer.to_string(),
        "an axis value this reader does not know: made by a newer blocks"
    );
}

#[test]
fn spring_takes_a_new_top_digit_so_every_older_code_reads_the_same_and_a_spring_with_another_curve_is_newer() {
    let style = |easing| Style { easing, ..plain() };
    assert_eq!(
        LookCode::new(style(Easing::Spring), None).unwrap().to_string(),
        "13ufx6"
    );
    assert_eq!(LookCode::new(style(Easing::Calm), None).unwrap().to_string(), "102aal");
    assert_eq!("13ufx6".parse::<LookCode>().unwrap().style(), &style(Easing::Spring));
    assert_eq!("13ural".parse::<LookCode>().unwrap_err(), CodeError::Newer);
}

#[test]
fn a_plain_page_takes_a_new_top_digit_so_every_older_code_reads_with_the_dot_grid() {
    let style = Style {
        page: Backdrop::Plain,
        ..plain()
    };
    assert_eq!(LookCode::new(style.clone(), None).unwrap().to_string(), "17mwx6");
    assert_eq!("17mwx6".parse::<LookCode>().unwrap().style(), &style);
    assert_eq!(plain().page, Backdrop::Dots);
}

#[test]
fn pill_takes_a_new_top_digit_so_every_older_code_reads_the_same_and_reads_back_as_pill() {
    let style = |buttons| Style { buttons, ..plain() };
    assert_eq!(
        LookCode::new(style(Buttons::Plain), None).unwrap().to_string(),
        "101yx6"
    );
    let pill = LookCode::new(style(Buttons::Pill), None).unwrap().to_string();
    assert_eq!(pill, "1dhaex6");
    assert_eq!(pill.parse::<LookCode>().unwrap().style(), &style(Buttons::Pill));
}
