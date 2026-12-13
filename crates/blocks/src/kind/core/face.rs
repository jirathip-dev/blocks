use crate::kind::{Block, FaceName, LaneState};

listed! { 45: Face(Face) = "face" }

kind! {
    /// An ASCII face as an avatar: `face` picks one of eight (else `name` does), and `state` plays its loop.
    pub struct Face {
        id: Option<String>,
        name: String,
        face: Option<FaceName>,
        state: Option<LaneState>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    vec![Block::Face(Box::new(Face::new("caret").id("caret").face(FaceName::Kook)))]
}
