use blocks::{AppBlock, Block, Built, Extensions, Fallback, Fault, Fields, Refused, Screen};

mod charts {
    use blocks::{Extensions, Refused};

    pub fn extensions() -> Result<Extensions, Refused> {
        Extensions::new().kind("candles")
    }
}

fn app(kind: &str) -> Block {
    let fallback = Fallback {
        title: kind.into(),
        ..Fallback::default()
    };
    Block::App(Box::new(AppBlock {
        kind: kind.into(),
        id: Some(kind.into()),
        fallback: Some(fallback),
        more: Fields::new(),
    }))
}

fn screen() -> Built {
    Built::of(
        &Screen::new()
            .id("home")
            .title("Home")
            .blocks(vec![app("herd"), app("candles")]),
    )
}

#[test]
fn an_app_checks_its_screens_against_its_own_kinds_and_its_packages() -> Result<(), Refused> {
    let ext = Extensions::new().kind("herd")?.and(charts::extensions()?)?;
    assert_eq!(ext.kinds(), ["candles", "herd"]);
    assert_eq!(screen().check(&ext.kinds()), []);
    assert_eq!(
        screen().check(&[]),
        [
            Fault::Unknown { kind: "herd".into() },
            Fault::Unknown { kind: "candles".into() }
        ]
    );
    Ok(())
}

#[test]
fn a_core_kind_s_name_or_a_kind_two_bundles_take_is_refused() {
    assert_eq!(
        Extensions::new().kind("card"),
        Err(Refused::Core { kind: "card".into() })
    );
    let twice = charts::extensions().and_then(|c| c.and(charts::extensions()?));
    assert_eq!(twice, Err(Refused::Twice { name: "candles".into() }));
}
