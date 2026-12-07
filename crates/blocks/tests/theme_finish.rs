use blocks::theme::{At, Finish, On, Rule, Variant, AXES};
use blocks::Block;

#[test]
fn every_row_puts_declarations_only() {
    for axis in AXES {
        for (value, rows) in axis.values {
            for row in rows.iter().filter(|r| r.on != On::Sheet) {
                let named = row
                    .put
                    .as_bytes()
                    .windows(2)
                    .any(|w| w[0] == b'.' && w[1].is_ascii_alphabetic());
                assert!(
                    !row.put.contains(['{', '}']) && !named,
                    "{} {value}: {}",
                    axis.name,
                    row.put
                );
            }
        }
    }
}

#[test]
fn a_row_lands_on_every_selector_of_its_finish() {
    let put = |at| Rule::on(Finish::Button, "x:y").at(at).css();
    assert_eq!(put(At::Part), "button,a.btn{x:y}");
    assert_eq!(put(At::Before), "button::before,a.btn::before{x:y}");
    assert_eq!(put(At::Variant(Variant::Primary)), "button.primary,a.btn.primary{x:y}");
    assert_eq!(
        Rule::on(Finish::Surface, "x:y").at(At::After).css(),
        ".as-surface::after{x:y}"
    );
}

#[test]
fn the_sixteen_finishes_have_distinct_names() {
    let mut names: Vec<&str> = Finish::ALL.map(Finish::name).to_vec();
    names.sort_unstable();
    names.dedup();
    assert_eq!(names.len(), 16);
}

#[test]
fn every_kind_a_row_names_is_a_kind() {
    let named: Vec<&str> = AXES
        .iter()
        .flat_map(|a| a.values.iter().flat_map(|(_, rows)| rows.iter()))
        .filter_map(|r| match r.on {
            On::Kinds(kinds) => Some(kinds.iter().copied()),
            _ => None,
        })
        .flatten()
        .collect();
    assert_ne!(named.len(), 0);
    for kind in named {
        assert!(Block::KINDS.contains(&kind), "{kind} is no kind");
    }
}
