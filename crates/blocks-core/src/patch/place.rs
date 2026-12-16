use super::Id;

pub(super) fn place<T: Id>(list: &mut Vec<T>, item: T, before: Option<&str>, after: Option<&str>) {
    let at = |id: Option<&str>| list.iter().position(|x| id.is_some() && x.key() == id);
    let i = at(before).or(at(after).map(|i| i + 1)).unwrap_or(list.len());
    list.insert(i, item);
}

pub(super) fn pull<T: Id>(list: &mut Vec<T>, id: &str) -> bool {
    let Some(i) = list.iter().position(|x| x.key() == Some(id)) else {
        return false;
    };
    drop(list.remove(i));
    true
}

#[cfg(kani)]
mod proofs {
    use super::*;

    #[derive(Clone, Copy, Debug, PartialEq, Eq)]
    struct Item(u8);

    const KEYS: [&str; 4] = ["a", "b", "c", "d"];

    impl Id for Item {
        fn key(&self) -> Option<&str> {
            KEYS.get(usize::from(self.0)).copied()
        }
    }

    #[kani::proof]
    #[kani::unwind(8)]
    fn place_and_pull_round_trip() {
        let a: u8 = kani::any();
        let b: u8 = kani::any();
        let before_idx: u8 = kani::any();
        let after_idx: u8 = kani::any();
        kani::assume(a < 3 && b < 3 && a != b);
        kani::assume(before_idx <= 3 && after_idx <= 3);
        let before = (before_idx < 3).then(|| KEYS[usize::from(before_idx)]);
        let after = (after_idx < 3).then(|| KEYS[usize::from(after_idx)]);

        let base = vec![Item(a), Item(b)];
        let mut list = base.clone();
        place(&mut list, Item(3), before, after);
        assert_eq!(list.len(), 3);
        let pos = list.iter().position(|x| *x == Item(3)).unwrap();
        if let Some(bk) = before {
            if let Some(bi) = base.iter().position(|x| x.key() == Some(bk)) {
                assert_eq!(pos, bi);
            }
        } else if let Some(ak) = after {
            if let Some(ai) = base.iter().position(|x| x.key() == Some(ak)) {
                assert_eq!(pos, ai + 1);
            }
        } else {
            assert_eq!(pos, 2);
        }
        assert!(pull(&mut list, "d"));
        assert_eq!(list, base);
        assert!(!pull(&mut list, "d"));
    }
}
