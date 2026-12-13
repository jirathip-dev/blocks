# Extensions: an app's and its packages' kinds in one bundle

An app's own kinds, and each package's, go in one `Extensions` value: `kind(name)` adds one, `and(other)` merges a package's in, and `kinds()` is the list `check`, `guard::lint` and `testing`'s `gate` take. A core kind's name is refused as `Refused::Core`, a kind two bundles take as `Refused::Twice`. A desktop app builds `Extensions` from `blocks-desktop` the same way with each kind's view, island and wrap, hands it to `Kit::extensions` and checks against `kit.names().kinds()`. A package depends on `blocks` with `default-features = false` and puts each renderer behind its own feature: `docs/consume/packages.md` in the blocks repo.

```rust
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
```
