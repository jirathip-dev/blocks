use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use super::{Steps, StepsStyle};
use crate::kind::sample::text;
use crate::kind::{Block, Card, Message, Mood, Role, Row, Section, SectionFrame};
use crate::Fault;

wire! {
    /// A step's state change on one block: the `mood` of the message `target` names.
    pub struct StorySet {
        target: String,
        mood: Mood,
    }
}

wire! {
    /// One step of a storyline: its `label` read out, the block ids it `show`s and `hide`s, the moods it `set`s and how long it holds in ms (default 2000).
    pub struct StoryStep {
        label: String,
        show: Option<Vec<String>>,
        hide: Option<Vec<String>>,
        set: Option<Vec<StorySet>>,
        hold: Option<u32>,
    }
}

wire! {
    /// One storyline a chip picks: its `id`, its chip `label` and its ordered `steps`.
    pub struct Storyline {
        id: String,
        label: String,
        steps: Vec<StoryStep>,
    }
}

wire! {
    /// A caption under the stage: its `title`, `subtitle` and the `step` (from 1) a tap jumps to; it is lit from that step until the next caption's.
    pub struct StoryCaption {
        title: String,
        subtitle: Option<String>,
        step: u32,
    }
}

impl StoryStep {
    /// How long the step holds while it plays, in ms.
    #[must_use]
    pub fn held(&self) -> u32 {
        self.hold.unwrap_or(2000)
    }
}

impl Steps {
    /// Whether it plays a scripted demo of its `stories`.
    #[must_use]
    pub fn plays(&self) -> bool {
        self.style == Some(StepsStyle::Play)
    }

    /// The storylines its chips pick.
    #[must_use]
    pub fn storylines(&self) -> &[Storyline] {
        self.stories.as_deref().unwrap_or_default()
    }

    /// Every block id a step of any story shows or hides.
    #[must_use]
    pub fn named(&self) -> BTreeSet<&str> {
        let steps = self.storylines().iter().flat_map(|s| &s.steps);
        let ids = steps.flat_map(|s| s.show.iter().chain(&s.hide).flatten());
        ids.map(String::as_str).collect()
    }

    /// The story and step (from 1) a local state value `"<story>/<step>"` names, else the first story's last step.
    #[must_use]
    pub fn at(&self, held: Option<&str>) -> (usize, usize) {
        let all = self.storylines();
        let named = held.and_then(|h| {
            let (id, n) = h.rsplit_once('/')?;
            let i = all.iter().position(|s| s.id == id)?;
            let n: usize = n.parse().ok()?;
            let len = all.get(i)?.steps.len();
            (1..=len).contains(&n).then_some((i, n))
        });
        named.unwrap_or_else(|| (0, all.first().map_or(0, |s| s.steps.len())))
    }

    /// The local state value of story `i` at step `n`.
    #[must_use]
    pub fn held(&self, i: usize, n: usize) -> String {
        let id = self.storylines().get(i).map_or("", |s| s.id.as_str());
        format!("{id}/{n}")
    }

    /// The value it starts at: the first story's last step.
    #[must_use]
    pub fn start(&self) -> String {
        let (i, n) = self.at(None);
        self.held(i, n)
    }

    /// The ids story `i` hides at step `n`: every id a step names, but what steps 1 to `n` show, in order, minus what they hide.
    #[must_use]
    pub fn hidden(&self, i: usize, n: usize) -> BTreeSet<String> {
        let mut out: BTreeSet<String> = self.named().into_iter().map(String::from).collect();
        let steps = self.storylines().get(i).map(|s| s.steps.as_slice()).unwrap_or_default();
        for s in steps.iter().take(n) {
            s.show.iter().flatten().for_each(|id| {
                out.remove(id);
            });
            out.extend(s.hide.iter().flatten().cloned());
        }
        out
    }

    /// The caption lit at step `n`: the one with the largest `step` at or below it.
    #[must_use]
    pub fn lit(&self, n: usize) -> Option<usize> {
        let caps = self.captions.iter().flatten().enumerate();
        let under = caps.filter(|(_, c)| usize::try_from(c.step).is_ok_and(|s| s <= n));
        under.max_by_key(|(_, c)| c.step).map(|(i, _)| i)
    }

    /// The line read out at story `i`, step `n`: "Plan our trip, step 2 of 5: the bird reacts".
    #[must_use]
    pub fn line(&self, i: usize, n: usize) -> String {
        let Some(s) = self.storylines().get(i) else {
            return String::new();
        };
        let step = n.checked_sub(1).and_then(|k| s.steps.get(k));
        let said = step.map_or("", |x| x.label.as_str());
        format!("{}, step {n} of {}: {said}", s.label, s.steps.len())
    }

    pub(super) fn unfit_play(&self) -> Option<String> {
        if self.steps.is_some() || self.bars.is_some() || self.items.is_some() {
            return Some("a play steps block with steps, bars or items".into());
        }
        if self.title.as_deref().is_none_or(|t| t.trim().is_empty()) {
            return Some("a play steps block with no `title`".into());
        }
        let all = self.storylines();
        if all.is_empty() {
            return Some("no story in `stories`".into());
        }
        let mut seen = BTreeSet::new();
        if let Some(s) = all.iter().find(|s| !seen.insert(s.id.as_str())) {
            return Some(format!("two stories share the id {}", s.id));
        }
        if let Some(s) = all.iter().find(|s| s.steps.is_empty()) {
            return Some(format!("story {}: no step", s.id));
        }
        let shortest = all.iter().map(|s| s.steps.len()).min().unwrap_or_default();
        self.captions.iter().flatten().find_map(|c| {
            let ok = usize::try_from(c.step).is_ok_and(|s| (1..=shortest).contains(&s));
            (!ok).then(|| {
                format!(
                    "caption {:?}: step {} is not from 1 to {shortest}, the shortest story's length",
                    c.title, c.step
                )
            })
        })
    }
}

#[derive(Default)]
pub(crate) struct StoryRefs {
    named: Vec<(String, String)>,
    moods: Vec<String>,
    messages: BTreeSet<String>,
}

impl StoryRefs {
    pub(crate) fn walk(&mut self, kind: &str, o: &Map<String, Value>, keys: &mut Vec<String>) {
        let id = o.get("id").and_then(Value::as_str).map(String::from);
        if kind == "message" {
            return self.messages.extend(id);
        }
        if o.get("style").and_then(Value::as_str) != Some("play") {
            return;
        }
        keys.extend(id);
        let stories = o.get("stories").and_then(Value::as_array).into_iter().flatten();
        let steps = stories.flat_map(|s| s.get("steps").and_then(Value::as_array).into_iter().flatten());
        for step in steps {
            for k in ["show", "hide"] {
                let ids = step.get(k).and_then(Value::as_array).into_iter().flatten();
                self.named.extend(ids.filter_map(Value::as_str).map(|id| (k.to_owned(), id.to_owned())));
            }
            let sets = step.get("set").and_then(Value::as_array).into_iter().flatten();
            for t in sets.filter_map(|x| x.get("target")?.as_str()) {
                self.named.push(("set".into(), t.into()));
                self.moods.push(t.into());
            }
        }
    }

    pub(crate) fn faults(self, ids: &BTreeMap<String, String>) -> Vec<Fault> {
        let aims = self.named.into_iter().filter(|(_, id)| !ids.contains_key(id));
        let mut out: Vec<Fault> = aims.map(|(field, id)| Fault::Aim { field, id }).collect();
        let moodless = self.moods.into_iter().filter(|t| ids.contains_key(t) && !self.messages.contains(t));
        out.extend(moodless.map(|t| Fault::Shape {
            kind: "steps".into(),
            why: format!("set gives {t} a mood, but it is no message"),
        }));
        out
    }
}

struct Told {
    id: &'static str,
    label: &'static str,
    who: &'static str,
    ask: &'static str,
    nod: &'static str,
    recall: &'static str,
    knows: [&'static str; 2],
    away: [(&'static str, &'static str); 3],
}

const TOLD: [Told; 3] = [
    Told {
        id: "trip",
        label: "Plan our Tassie trip",
        who: "Pip",
        ask: "Plan our Tassie trip for March?",
        nod: "Ooh, Tassie! Leave it with me.",
        recall: "Noted from last time: no drives over 3 hours, and Sam is vegetarian.",
        knows: ["No drives over 3 hours", "Sam is vegetarian"],
        away: [
            ("Flights held", "14–21 March, waiting for your OK"),
            ("Two cabins picked", "each under 3 hours' drive"),
            ("Three dinners", "vegetarian mains, tables for two"),
        ],
    },
    Told {
        id: "dinner",
        label: "Plan this week's dinners",
        who: "Basil",
        ask: "Can you plan dinners for this week?",
        nod: "Yes chef! On it.",
        recall: "Keeping it nut-free like always, and quick on weeknights.",
        knows: ["No nuts in the house", "Quick on weeknights"],
        away: [
            ("Seven dinners", "nut-free, quick Monday to Thursday"),
            ("Shopping list", "23 items, about $64"),
            ("Delivery held", "Sunday 9 am, waiting for your OK"),
        ],
    },
    Told {
        id: "gift",
        label: "Find a gift for Mum",
        who: "Rosie",
        ask: "Find a birthday gift for Mum?",
        nod: "A present hunt! My favourite.",
        recall: "She's into her garden these days, and you like to keep it around $80.",
        knows: ["Mum loves her garden", "Gifts around $80"],
        away: [
            ("A kneeling garden seat", "$72, arrives Thursday"),
            ("Card drafted", "ready for you to sign"),
            ("Nothing bought yet", "one tap to order"),
        ],
    },
];

const STEPS: [(&str, u32); 5] = [
    ("you ask", 1800),
    ("the bird reacts", 2000),
    ("it remembers you", 2600),
    ("you're away, it works", 3400),
    ("while you were away", 4600),
];

const CAPTIONS: [(&str, &str); 4] = [
    ("Your own plan", "Runs on the AI plan you already pay for."),
    ("Alive", "Each agent is a bird that reacts as it works."),
    (
        "Remembers you and stays home",
        "It learns what you like; its memory stays on your Mac.",
    ),
    ("Works while you're away", "Ask, walk away, come back to it done."),
];

fn said(id: String, role: Role, who: &str, blocks: Vec<Block>) -> Block {
    Block::Message(Box::new(Message::new(role, who).id(id).blocks(blocks)))
}

fn row(id: String, title: &str, subtitle: Option<&str>) -> Block {
    let r = Row::new(title).id(id);
    Block::Row(Box::new(match subtitle {
        Some(s) => r.subtitle(s),
        None => r,
    }))
}

fn summary(id: &str, t: &Told) -> Block {
    let rows = t.away.iter().enumerate().map(|(i, (a, b))| row(format!("{id}-{i}"), a, Some(b)));
    let all = std::iter::once(text(&format!("{id}-h"), "**While you were away**")).chain(rows);
    said(id.into(), Role::Agent, t.who, all.collect())
}

fn steps(t: &Told) -> Vec<StoryStep> {
    let k = t.id;
    let shows: [Vec<String>; 5] = [
        vec![format!("{k}-ask"), format!("{k}-mask"), format!("{k}-plan")],
        vec![format!("{k}-nod")],
        vec![format!("{k}-recall"), format!("{k}-mem")],
        vec![format!("{k}-away"), format!("{k}-work")],
        vec![format!("{k}-sum"), format!("{k}-msum")],
    ];
    let moods = [None, Some(Mood::Curious), None, Some(Mood::Busy), Some(Mood::Happy)];
    STEPS
        .iter()
        .zip(shows)
        .zip(moods)
        .map(|(((label, hold), show), mood)| StoryStep {
            label: (*label).into(),
            show: Some(show),
            hide: None,
            set: mood.map(|mood| {
                vec![StorySet {
                    target: format!("{k}-nod"),
                    mood,
                }]
            }),
            hold: Some(*hold),
        })
        .collect()
}

fn stage() -> Block {
    let mut chat = vec![];
    let mut side = vec![];
    let mut phone = vec![];
    for t in &TOLD {
        let k = t.id;
        let ask = |id: String| said(id.clone(), Role::Owner, "You", vec![text(&format!("{id}-t"), t.ask)]);
        chat.push(ask(format!("{k}-mask")));
        let tools = t.away.iter().enumerate();
        let work = tools.map(|(i, (a, _))| row(format!("{k}-work-{i}"), a, Some("done")));
        chat.push(said(format!("{k}-work"), Role::Agent, t.who, work.collect()));
        chat.push(summary(&format!("{k}-msum"), t));
        let plan = row(format!("{k}-plan-r"), "Your AI plan", Some("the one you already pay for"));
        side.push(Block::Card(Box::new(
            Card::new().id(format!("{k}-plan")).title("Runs on").blocks(vec![plan]),
        )));
        let knows = t.knows.iter().enumerate().map(|(i, x)| row(format!("{k}-know-{i}"), x, None));
        let home = row(format!("{k}-home"), "Kept on this Mac", Some("never in someone else's cloud"));
        side.push(Block::Card(Box::new(
            Card::new()
                .id(format!("{k}-mem"))
                .title(format!("{} remembers", t.who))
                .blocks(knows.chain([home]).collect::<Vec<_>>()),
        )));
        phone.push(ask(format!("{k}-ask")));
        for (id, line) in [("nod", t.nod), ("recall", t.recall)] {
            let id = format!("{k}-{id}");
            phone.push(said(id.clone(), Role::Agent, t.who, vec![text(&format!("{id}-t"), line)]));
        }
        let away = format!("You're away. {} keeps going.", t.who);
        phone.push(said(
            format!("{k}-away"),
            Role::System,
            "cooee",
            vec![text(&format!("{k}-away-t"), &away)],
        ));
        phone.push(summary(&format!("{k}-sum"), t));
    }
    let inset = |id: &str, header: &str, blocks: Vec<Block>| {
        Block::Section(Box::new(
            Section::new(blocks).id(id).header(header).frame(SectionFrame::Inset),
        ))
    };
    Block::Section(Box::new(
        Section::new(vec![
            inset("story-mac", "cooee · Mac", chat),
            inset("story-side", "Mac · beside the chat", side),
            inset("story-phone", "cooee · iPhone", phone),
        ])
        .id("story-stage")
        .columns(true),
    ))
}

pub(super) fn sample() -> Block {
    let stories = TOLD.iter().map(|t| Storyline {
        id: t.id.into(),
        label: t.label.into(),
        steps: steps(t),
    });
    let captions = CAPTIONS.iter().zip(1..).map(|((title, sub), step)| StoryCaption {
        title: (*title).into(),
        subtitle: Some((*sub).into()),
        step,
    });
    let story = Steps::new()
        .id("story")
        .title("Watch a bird at work")
        .style(StepsStyle::Play)
        .stories(stories.collect::<Vec<_>>())
        .blocks(vec![stage()])
        .captions(captions.collect::<Vec<_>>())
        .repeat(true);
    Block::Steps(Box::new(story))
}
