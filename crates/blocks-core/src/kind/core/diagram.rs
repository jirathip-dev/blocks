use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::Number;

use crate::kind::{Block, Node, NodeLook, Nodes, Tone};

listed! { 20: Diagram(Diagram) = "diagram" }

words!(DiagramLayout { States, Layers });

wire! {
    /// A link of a layered diagram: `from` is drawn a layer above `to`, the node it blocks.
    pub struct DiagramEdge {
        from: String,
        to: String,
    }
}

kind! {
    /// A diagram: a state chart from its source, with counts and its nodes; with `layout: layers`, a graph of its nodes and `edges` in layers top to bottom, each cycle's edges marked.
    pub struct Diagram {
        id: Option<String>,
        title: Option<String>,
        source: String,
        selected: Option<String>,
        counts: Option<BTreeMap<String, Number>>,
        nodes: Option<Nodes>,
        layout: Option<DiagramLayout>,
        edges: Option<Vec<DiagramEdge>>,
    }
}

pub(super) fn sample() -> Vec<Block> {
    let node = |id: &str, label: &str, state: Tone| Node {
        id: Some(id.into()),
        label: Some(label.into()),
        state: Some(state),
        ..Node::default()
    };
    let nodes = vec![
        Node {
            look: Some(NodeLook::Dim),
            ..node("w", "#101 wire", Tone::Done)
        },
        Node {
            chips: Some(vec!["impl".into()]),
            ..node("l", "#102 layout", Tone::Working)
        },
        Node {
            chips: Some(vec!["review".into(), "2 rounds".into()]),
            ..node("r", "#103 web", Tone::Needs)
        },
        node("s", "#104 swift", Tone::Idle),
        Node {
            look: Some(NodeLook::Ghost),
            ..node("g", "#105 desk", Tone::Warn)
        },
    ];
    let edges = [("w", "l"), ("l", "r"), ("l", "s"), ("r", "g"), ("s", "g"), ("g", "s")].map(|(from, to)| DiagramEdge {
        from: from.into(),
        to: to.into(),
    });
    vec![
        Block::Diagram(Box::new(Diagram::new("[*] --> a\na --> b").id("flow").title("Flow"))),
        Block::Diagram(Box::new(
            Diagram::new("")
                .id("deps")
                .title("Blocked by")
                .layout(DiagramLayout::Layers)
                .selected("l")
                .nodes(Nodes::List(nodes))
                .edges(edges.to_vec()),
        )),
    ]
}
