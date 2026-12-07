mod action_no_id;
mod actions_many;
mod baseline_grew;
mod baseline_stale;
mod buttons_many;
mod catalog_action;
mod catalog_field;
mod catalog_input;
mod catalog_kind;
mod catalog_link;
mod catalog_media;
mod catalog_open;
mod catalog_size;
mod clipped_text;
mod console;
mod contrast;
mod dead_control;
mod depth;
mod destructive_unconfirmed;
mod dropped;
mod empty_state;
mod error_screen;
mod fault;
mod fixed_width;
mod format_mixed;
mod frame_budget;
mod glance_heavy;
mod handlers_unlisted;
mod hatch_grew;
mod island_unsized;
mod label_empty;
mod label_long;
mod label_twice;
mod level_blocks;
mod menu_nested;
mod motion;
mod nav_depth;
mod nesting;
mod no_name;
mod no_size;
mod old_kind;
mod overflow;
mod overlap;
mod overlay_stack;
mod placeholder;
mod primary_twice;
mod private_selector;
mod raw_colour;
mod seed_missing;
mod sent_differs;
mod stream_no_id;
mod summary_long;
mod tap_empty;
mod tap_target;
mod text_wall;
mod theme_stale;
mod theme_unpinned;
mod title_long;
mod tree;
mod truncated;
mod unanswered;
mod unstable;
mod untitled;
mod unused_ignore;

use crate::guard::cx::Cx;
use crate::guard::{Rule, Seen};

/// Every rule of the table, one file each in this folder.
pub static RULES: &[&Rule] = &[
    &action_no_id::RULE,
    &actions_many::RULE,
    &baseline_grew::RULE,
    &baseline_stale::RULE,
    &buttons_many::RULE,
    &catalog_action::RULE,
    &catalog_field::RULE,
    &catalog_input::RULE,
    &catalog_kind::RULE,
    &catalog_link::RULE,
    &catalog_media::RULE,
    &catalog_open::RULE,
    &catalog_size::RULE,
    &clipped_text::RULE,
    &console::RULE,
    &contrast::RULE,
    &dead_control::RULE,
    &depth::RULE,
    &destructive_unconfirmed::RULE,
    &dropped::RULE,
    &empty_state::RULE,
    &error_screen::RULE,
    &fault::RULE,
    &fixed_width::RULE,
    &format_mixed::RULE,
    &frame_budget::RULE,
    &glance_heavy::RULE,
    &handlers_unlisted::RULE,
    &hatch_grew::RULE,
    &island_unsized::RULE,
    &label_empty::RULE,
    &label_long::RULE,
    &label_twice::RULE,
    &level_blocks::RULE,
    &menu_nested::RULE,
    &motion::RULE,
    &nav_depth::RULE,
    &nesting::RULE,
    &no_name::RULE,
    &no_size::RULE,
    &old_kind::RULE,
    &overflow::RULE,
    &overlap::RULE,
    &overlay_stack::RULE,
    &placeholder::RULE,
    &primary_twice::RULE,
    &private_selector::RULE,
    &raw_colour::RULE,
    &seed_missing::RULE,
    &sent_differs::RULE,
    &stream_no_id::RULE,
    &summary_long::RULE,
    &tap_empty::RULE,
    &tap_target::RULE,
    &text_wall::RULE,
    &theme_stale::RULE,
    &theme_unpinned::RULE,
    &title_long::RULE,
    &tree::RULE,
    &truncated::RULE,
    &unanswered::RULE,
    &unstable::RULE,
    &untitled::RULE,
    &unused_ignore::RULE,
];

pub(super) const CHECKS: &[fn(&Cx, &mut Vec<Seen>)] = &[
    action_no_id::check,
    actions_many::check,
    buttons_many::check,
    catalog_action::check,
    catalog_field::check,
    catalog_input::check,
    catalog_kind::check,
    catalog_link::check,
    catalog_media::check,
    catalog_open::check,
    catalog_size::check,
    dead_control::check,
    depth::check,
    destructive_unconfirmed::check,
    empty_state::check,
    fault::check,
    format_mixed::check,
    glance_heavy::check,
    island_unsized::check,
    label_empty::check,
    label_long::check,
    label_twice::check,
    level_blocks::check,
    menu_nested::check,
    nav_depth::check,
    nesting::check,
    old_kind::check,
    overlay_stack::check,
    placeholder::check,
    primary_twice::check,
    stream_no_id::check,
    summary_long::check,
    tap_empty::check,
    text_wall::check,
    title_long::check,
    untitled::check,
];
