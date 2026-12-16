use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

use blocks_core::{Block, Part, Span, Text};
use egui::epaint::Mesh;
use egui::{
    pos2, vec2, Align, Button, Color32, CornerRadius, Direction, Frame, Layout, Margin, Rect, RichText, Shape,
    TextStyle, TextWrapMode, Ui, UiBuilder,
};

use crate::bidi;
use crate::cx::Cx;
use crate::look::TAP;

pub(crate) const EPS: f32 = 2.0;
pub(crate) const DEPTH: f32 = 24.0;
pub(crate) const NEAR: f32 = 48.0;
const DOT: f32 = 6.0;
const WIDE: f32 = 600.0;
const COMPACT: f32 = 36.0;
const LIFT: f32 = 12.0;

#[derive(Clone, Copy, Debug, Default, Eq, PartialEq)]
pub(crate) struct FadeEdges {
    pub(crate) start: bool,
    pub(crate) end: bool,
}

impl FadeEdges {
    pub(crate) fn compute(offset: f32, view: f32, content: f32) -> Self {
        let overflow = content - view;
        if overflow <= EPS {
            return Self::default();
        }
        let at = offset.abs().clamp(0.0, overflow);
        Self {
            start: at > EPS,
            end: overflow - at > EPS,
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct FollowAnchor {
    pub(crate) following: bool,
    pub(crate) unread: bool,
    pub(crate) initialized: bool,
    pub(crate) last_content_h: f32,
    pub(crate) last_sig: u64,
    pub(crate) pin_frames: u8,
    pub(crate) pending_offset: Option<f32>,
    pub(crate) visible: Option<(String, f32)>,
}

impl Default for FollowAnchor {
    fn default() -> Self {
        Self::new(true)
    }
}

impl FollowAnchor {
    pub(crate) fn new(following: bool) -> Self {
        Self {
            following,
            unread: false,
            initialized: false,
            last_content_h: 0.0,
            last_sig: 0,
            pin_frames: if following { 2 } else { 0 },
            pending_offset: None,
            visible: None,
        }
    }

    pub(crate) fn bottom_gap(offset: f32, view: f32, content: f32) -> f32 {
        (content - view - offset).max(0.0)
    }

    pub(crate) fn on_content(&mut self, sig: u64, overflow: bool) {
        if self.initialized && sig != self.last_sig {
            if self.following {
                self.pin_frames = 2;
            } else if overflow {
                self.unread = true;
            }
        }
        self.last_sig = sig;
        self.initialized = true;
    }

    pub(crate) fn step_scroll(&mut self, offset: f32, view: f32, content: f32) -> Option<f32> {
        let overflow = content - view;
        if overflow <= EPS {
            self.last_content_h = content;
            return None;
        }
        let gap = Self::bottom_gap(offset, view, content);
        if self.pin_frames > 0 {
            self.pin_frames = self.pin_frames.saturating_sub(1);
            self.last_content_h = content;
            return self.following.then_some(overflow);
        }
        if self.following {
            let grew = (content - self.last_content_h).max(0.0);
            if grew > 0.5 && gap <= NEAR + grew {
                self.last_content_h = content;
                return Some(overflow);
            }
            if gap > NEAR {
                self.following = false;
            }
        } else if gap <= NEAR {
            self.following = true;
            self.unread = false;
        }
        self.last_content_h = content;
        None
    }

    pub(crate) fn jump(&mut self) {
        self.following = true;
        self.unread = false;
        self.pin_frames = 2;
        self.visible = None;
    }

    pub(crate) fn compensate_above(prev_top: f32, now_top: f32, offset: f32) -> f32 {
        let delta = now_top - prev_top;
        if delta.abs() > 0.5 {
            (offset + delta).max(0.0)
        } else {
            offset
        }
    }

    pub(crate) fn compensate_paused(
        &mut self,
        spans: &[(String, f32, f32)],
        origin_y: f32,
        offset: f32,
        view_h: f32,
        content: f32,
    ) -> Option<f32> {
        if self.following {
            return None;
        }
        let (key, prev_top) = self.visible.as_ref()?;
        let now_top = block_content_top(spans, key, origin_y)?;
        let overflow = (content - view_h).max(0.0);
        let next = Self::compensate_above(*prev_top, now_top, offset).clamp(0.0, overflow);
        if (next - offset).abs() <= 0.5 {
            return None;
        }
        self.visible = Some((key.clone(), now_top));
        self.last_content_h = content;
        Some(next)
    }

    pub(crate) fn record_visible(&mut self, spans: &[(String, f32, f32)], origin_y: f32, anchor_top: f32) {
        self.visible = if self.following {
            None
        } else {
            first_visible(spans, origin_y, anchor_top)
        };
    }
}

pub(crate) fn has_message(blocks: &[Block], id: &str) -> bool {
    blocks.iter().any(|b| match b {
        Block::Message(m) => m.id.as_deref() == Some(id),
        Block::Section(s) => has_message(&s.blocks, id),
        Block::Card(c) => c.blocks.as_deref().is_some_and(|inner| has_message(inner, id)),
        Block::List(l) => has_message(&l.rows, id),
        _ => false,
    })
}

fn block_content_top(spans: &[(String, f32, f32)], key: &str, origin_y: f32) -> Option<f32> {
    spans.iter().find_map(|(k, y, _)| (k == key).then_some(*y - origin_y))
}

fn first_visible(spans: &[(String, f32, f32)], origin_y: f32, anchor_top: f32) -> Option<(String, f32)> {
    let mut fallback = None;
    for (key, y, h) in spans {
        let content_top = *y - origin_y;
        if *y >= anchor_top - 1.0 {
            return Some((key.clone(), content_top));
        }
        if fallback.is_none() && *y + *h > anchor_top + 1.0 {
            fallback = Some((key.clone(), content_top));
        }
    }
    fallback
}

pub(crate) fn paint_x(ui: &Ui, rect: Rect, edges: FadeEdges, surface: Color32) {
    let rtl = ui.layout().main_dir() == Direction::RightToLeft;
    let left = if rtl { edges.end } else { edges.start };
    let right = if rtl { edges.start } else { edges.end };
    let w = DEPTH.min(rect.width() * 0.5);
    if w <= 0.0 {
        return;
    }
    if left {
        let strip = Rect::from_min_max(rect.left_top(), pos2(rect.left() + w, rect.bottom()));
        quad_x(ui, strip, surface, Color32::TRANSPARENT);
    }
    if right {
        let strip = Rect::from_min_max(pos2(rect.right() - w, rect.top()), rect.right_bottom());
        quad_x(ui, strip, Color32::TRANSPARENT, surface);
    }
}

pub(crate) fn paint_y(ui: &Ui, rect: Rect, edges: FadeEdges, top_depth: f32, bottom_depth: f32, surface: Color32) {
    if edges.start {
        let h = top_depth.min(rect.height() * 0.5);
        if h > 0.0 {
            let strip = Rect::from_min_max(rect.left_top(), pos2(rect.right(), rect.top() + h));
            quad_y(ui, strip, surface, Color32::TRANSPARENT);
        }
    }
    if edges.end {
        let h = bottom_depth.min(rect.height() * 0.5);
        if h > 0.0 {
            let strip = Rect::from_min_max(pos2(rect.left(), rect.bottom() - h), rect.right_bottom());
            quad_y(ui, strip, Color32::TRANSPARENT, surface);
        }
    }
}

fn quad_x(ui: &Ui, r: Rect, left: Color32, right: Color32) {
    let mut m = Mesh::default();
    m.colored_vertex(r.left_top(), left);
    m.colored_vertex(r.right_top(), right);
    m.colored_vertex(r.right_bottom(), right);
    m.colored_vertex(r.left_bottom(), left);
    m.add_triangle(0, 1, 2);
    m.add_triangle(0, 2, 3);
    ui.painter().add(Shape::mesh(m));
}

fn quad_y(ui: &Ui, r: Rect, top: Color32, bottom: Color32) {
    let mut m = Mesh::default();
    m.colored_vertex(r.left_top(), top);
    m.colored_vertex(r.right_top(), top);
    m.colored_vertex(r.right_bottom(), bottom);
    m.colored_vertex(r.left_bottom(), bottom);
    m.add_triangle(0, 1, 2);
    m.add_triangle(0, 2, 3);
    ui.painter().add(Shape::mesh(m));
}

pub(crate) fn stream_signature(blocks: &[Block]) -> u64 {
    let mut h = DefaultHasher::new();
    hash_blocks(blocks, &mut h);
    h.finish()
}

fn hash_blocks(blocks: &[Block], h: &mut DefaultHasher) {
    blocks.len().hash(h);
    for b in blocks {
        match b {
            Block::Message(m) => {
                m.id.hash(h);
                if let Some(inner) = &m.blocks {
                    hash_blocks(inner, h);
                }
            }
            Block::Text(t) | Block::Prose(t) => hash_text(t, h),
            Block::List(l) => hash_blocks(&l.rows, h),
            Block::Card(c) => {
                if let Some(inner) = &c.blocks {
                    hash_blocks(inner, h);
                }
            }
            Block::Section(s) => hash_blocks(&s.blocks, h),
            _ => b.id().hash(h),
        }
    }
}

fn hash_text(t: &Text, h: &mut DefaultHasher) {
    t.id.hash(h);
    t.text.hash(h);
    t.markdown.hash(h);
    t.streaming.hash(h);
    if let Some(parts) = &t.parts {
        hash_parts(parts, h);
    }
}

fn hash_spans(spans: &[Span], h: &mut DefaultHasher) {
    spans.len().hash(h);
    for s in spans {
        s.text.hash(h);
        s.link.hash(h);
        s.image.hash(h);
        s.check.hash(h);
    }
}

fn hash_parts(parts: &[Part], h: &mut DefaultHasher) {
    parts.len().hash(h);
    for part in parts {
        std::mem::discriminant(part).hash(h);
        match part {
            Part::Heading { level, spans } => {
                level.hash(h);
                hash_spans(spans, h);
            }
            Part::Para { spans } | Part::Quote { spans } => hash_spans(spans, h),
            Part::List { ordered, items, .. } => {
                ordered.hash(h);
                items.len().hash(h);
                for item in items {
                    hash_spans(item, h);
                }
            }
            Part::Code { lang, text, .. } => {
                lang.hash(h);
                text.hash(h);
            }
            Part::Rule => {}
            Part::Table { head, rows, .. } => {
                head.len().hash(h);
                for cell in head {
                    hash_spans(cell, h);
                }
                rows.len().hash(h);
                for row in rows {
                    row.len().hash(h);
                    for cell in row {
                        hash_spans(cell, h);
                    }
                }
            }
        }
    }
}

pub(crate) fn jump_pill(view: Rect, unread: bool, ui: &mut Ui, cx: &mut Cx<'_>) -> bool {
    let look = cx.look;
    let narrow = view.width() < WIDE;
    let height = if narrow { TAP } else { COMPACT };
    let label = RichText::new("\u{2193}  Jump to latest")
        .small()
        .strong()
        .color(look.fg(ui));
    let text_w = bidi::text(ui, label.clone())
        .into_galley(ui, Some(TextWrapMode::Extend), f32::INFINITY, TextStyle::Body)
        .size()
        .x;
    let dot_w = if unread { DOT + 8.0 } else { 0.0 };
    let pad_x = if narrow { 32.0 } else { 24.0 };
    let width = (text_w + dot_w + pad_x).min(view.width());
    let bottom = (view.bottom() - LIFT).max(view.top() + height);
    let left = (view.center().x - width * 0.5).max(view.left());
    let at = Rect::from_min_size(pos2(left, bottom - height), vec2(width, height));
    let mut clicked = false;
    ui.scope_builder(
        UiBuilder::new()
            .max_rect(at)
            .layout(Layout::left_to_right(Align::Center)),
        |ui| {
            let frame = look
                .floating(ui)
                .unwrap_or_else(|| Frame::new().fill(look.card(ui)).stroke((1.0, look.edge(ui))))
                .corner_radius(CornerRadius::same(255))
                .inner_margin(Margin::symmetric(if narrow { 14 } else { 10 }, 4));
            frame.show(ui, |ui| {
                let btn = Button::new(bidi::text(ui, label)).frame(false);
                let resp = ui.add(btn);
                let accessible = if unread {
                    "Jump to latest, new messages"
                } else {
                    "Jump to latest"
                };
                ui.ctx().accesskit_node_builder(resp.id, |n| n.set_label(accessible));
                if unread {
                    let (dot_rect, _) = ui.allocate_exact_size(vec2(DOT, DOT), egui::Sense::hover());
                    ui.painter().circle_filled(dot_rect.center(), DOT * 0.5, look.link(ui));
                }
                if resp.clicked() {
                    clicked = true;
                }
            });
        },
    );
    clicked
}

#[cfg(test)]
mod tests {
    use blocks_core::{Block, Part, Span, Text};

    use super::{stream_signature, FadeEdges, FollowAnchor};

    #[test]
    fn fade_edges_only_draw_when_content_overflows() {
        assert_eq!(FadeEdges::compute(0.0, 200.0, 200.0), FadeEdges::default());
        assert_eq!(FadeEdges::compute(0.0, 200.0, 201.5), FadeEdges::default());
        assert_eq!(
            FadeEdges::compute(0.0, 200.0, 320.0),
            FadeEdges {
                start: false,
                end: true
            }
        );
        assert_eq!(
            FadeEdges::compute(40.0, 200.0, 320.0),
            FadeEdges { start: true, end: true }
        );
        assert_eq!(
            FadeEdges::compute(120.0, 200.0, 320.0),
            FadeEdges {
                start: true,
                end: false
            }
        );
    }

    #[test]
    fn follow_anchor_tracks_scroll_unread_jump_and_text_parts_signature() {
        let mut f = FollowAnchor::new(true);
        let mk = |s: &str| {
            vec![Block::Text(Box::new(Text::new().id("t1").streaming(true).parts(vec![
                Part::Para {
                    spans: vec![Span {
                        text: s.into(),
                        ..Span::default()
                    }],
                },
            ])))]
        };
        let sig1 = stream_signature(&mk("Token one"));
        let sig2 = stream_signature(&mk("Token one, token two"));
        assert_ne!(sig1, sig2);
        f.on_content(sig1, true);
        assert_eq!(f.step_scroll(0.0, 200.0, 500.0), Some(300.0));
        assert_eq!(f.step_scroll(300.0, 200.0, 500.0), Some(300.0));
        assert!(f.following);
        assert_eq!(f.step_scroll(280.0, 200.0, 500.0), None);
        assert!(f.following);
        assert_eq!(f.step_scroll(260.0, 200.0, 500.0), None);
        assert!(f.following);
        assert_eq!(f.step_scroll(240.0, 200.0, 500.0), None);
        assert!(!f.following);
        assert!(!f.unread);
        f.on_content(sig2, true);
        assert!(f.unread);
        f.jump();
        assert!(f.following);
        assert!(!f.unread);
        assert_eq!(f.step_scroll(120.0, 200.0, 560.0), Some(360.0));
    }
}
