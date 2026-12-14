mod action_no_id;
mod actions_many;
mod baseline_grew;
mod baseline_stale;
mod buttons_many;
mod capability_undeclared;
mod card_nested;
mod catalog_action;
mod catalog_field;
mod catalog_input;
mod catalog_kind;
mod catalog_link;
mod catalog_media;
mod catalog_open;
mod catalog_size;
mod chips_follow_up_many;
mod chips_too_many;
mod chrome_over_pillified;
mod clipped_text;
mod code_overflow;
mod console;
mod contract_lost_confirm;
mod contract_missing_action;
mod contract_missing_data;
mod contract_missing_field;
mod contrast;
mod copy_ai_slop;
mod css_anti_slop;
mod dead_control;
mod depth;
mod destructive_unconfirmed;
mod dropped;
mod empty_state;
mod error_screen;
mod fault;
mod fixed_escape;
mod fixed_width;
mod format_mixed;
mod frame_budget;
mod glance_heavy;
mod handlers_unlisted;
mod hatch_grew;
mod icon_unknown;
mod island_unsized;
mod label_empty;
mod label_long;
mod label_twice;
mod layout_hero_slop;
mod level_blocks;
mod menu_nested;
mod motion;
mod nav_depth;
mod nav_group_too_long;
mod nav_missing_icon;
mod nesting;
mod no_inline_waiver;
mod no_name;
mod no_restyle;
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
mod shell_side_chrome;
mod sibling_alignment;
mod skill_stale;
mod state_fixtures;
mod sticky_budget;
mod stream_no_id;
mod summary_long;
mod tap_empty;
mod tap_target;
mod text_wall;
mod theme_stale;
mod theme_unpinned;
mod title_long;
mod tone_unknown;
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
    &capability_undeclared::RULE,
    &card_nested::RULE,
    &catalog_action::RULE,
    &catalog_field::RULE,
    &catalog_input::RULE,
    &catalog_kind::RULE,
    &catalog_link::RULE,
    &catalog_media::RULE,
    &catalog_open::RULE,
    &catalog_size::RULE,
    &chips_follow_up_many::RULE,
    &chips_too_many::RULE,
    &chrome_over_pillified::RULE,
    &clipped_text::RULE,
    &code_overflow::RULE,
    &console::RULE,
    &contract_lost_confirm::RULE,
    &contract_missing_action::RULE,
    &contract_missing_data::RULE,
    &contract_missing_field::RULE,
    &contrast::RULE,
    &copy_ai_slop::RULE,
    &css_anti_slop::RULE,
    &dead_control::RULE,
    &depth::RULE,
    &destructive_unconfirmed::RULE,
    &dropped::RULE,
    &empty_state::RULE,
    &error_screen::RULE,
    &fault::RULE,
    &fixed_escape::RULE,
    &fixed_width::RULE,
    &format_mixed::RULE,
    &frame_budget::RULE,
    &glance_heavy::RULE,
    &handlers_unlisted::RULE,
    &hatch_grew::RULE,
    &icon_unknown::RULE,
    &island_unsized::RULE,
    &label_empty::RULE,
    &label_long::RULE,
    &label_twice::RULE,
    &layout_hero_slop::RULE,
    &level_blocks::RULE,
    &menu_nested::RULE,
    &motion::RULE,
    &nav_depth::RULE,
    &nav_group_too_long::RULE,
    &nav_missing_icon::RULE,
    &nesting::RULE,
    &no_inline_waiver::RULE,
    &no_name::RULE,
    &no_restyle::RULE,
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
    &shell_side_chrome::RULE,
    &sibling_alignment::RULE,
    &skill_stale::RULE,
    &state_fixtures::RULE,
    &sticky_budget::RULE,
    &stream_no_id::RULE,
    &summary_long::RULE,
    &tap_empty::RULE,
    &tap_target::RULE,
    &text_wall::RULE,
    &theme_stale::RULE,
    &theme_unpinned::RULE,
    &title_long::RULE,
    &tone_unknown::RULE,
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
    capability_undeclared::check,
    card_nested::check,
    catalog_action::check,
    catalog_field::check,
    catalog_input::check,
    catalog_kind::check,
    catalog_link::check,
    catalog_media::check,
    catalog_open::check,
    catalog_size::check,
    chips_follow_up_many::check,
    chips_too_many::check,
    chrome_over_pillified::check,
    copy_ai_slop::check,
    dead_control::check,
    depth::check,
    destructive_unconfirmed::check,
    empty_state::check,
    fault::check,
    format_mixed::check,
    glance_heavy::check,
    icon_unknown::check,
    island_unsized::check,
    label_empty::check,
    label_long::check,
    label_twice::check,
    layout_hero_slop::check,
    level_blocks::check,
    menu_nested::check,
    nav_depth::check,
    nav_group_too_long::check,
    nav_missing_icon::check,
    nesting::check,
    no_inline_waiver::check,
    old_kind::check,
    overlay_stack::check,
    placeholder::check,
    primary_twice::check,
    shell_side_chrome::check,
    stream_no_id::check,
    summary_long::check,
    tap_empty::check,
    text_wall::check,
    title_long::check,
    tone_unknown::check,
    untitled::check,
];

/// The guard version: the newest `since` of the table.
pub const VERSION: u16 = newest(&[
    action_no_id::RULE.since,
    actions_many::RULE.since,
    baseline_grew::RULE.since,
    baseline_stale::RULE.since,
    buttons_many::RULE.since,
    capability_undeclared::RULE.since,
    card_nested::RULE.since,
    catalog_action::RULE.since,
    catalog_field::RULE.since,
    catalog_input::RULE.since,
    catalog_kind::RULE.since,
    catalog_link::RULE.since,
    catalog_media::RULE.since,
    catalog_open::RULE.since,
    catalog_size::RULE.since,
    chips_follow_up_many::RULE.since,
    chips_too_many::RULE.since,
    chrome_over_pillified::RULE.since,
    clipped_text::RULE.since,
    code_overflow::RULE.since,
    console::RULE.since,
    contract_lost_confirm::RULE.since,
    contract_missing_action::RULE.since,
    contract_missing_data::RULE.since,
    contract_missing_field::RULE.since,
    contrast::RULE.since,
    copy_ai_slop::RULE.since,
    css_anti_slop::RULE.since,
    dead_control::RULE.since,
    depth::RULE.since,
    destructive_unconfirmed::RULE.since,
    dropped::RULE.since,
    empty_state::RULE.since,
    error_screen::RULE.since,
    fault::RULE.since,
    fixed_escape::RULE.since,
    fixed_width::RULE.since,
    format_mixed::RULE.since,
    frame_budget::RULE.since,
    glance_heavy::RULE.since,
    handlers_unlisted::RULE.since,
    hatch_grew::RULE.since,
    icon_unknown::RULE.since,
    island_unsized::RULE.since,
    label_empty::RULE.since,
    label_long::RULE.since,
    label_twice::RULE.since,
    layout_hero_slop::RULE.since,
    level_blocks::RULE.since,
    menu_nested::RULE.since,
    motion::RULE.since,
    nav_depth::RULE.since,
    nav_group_too_long::RULE.since,
    nav_missing_icon::RULE.since,
    nesting::RULE.since,
    no_inline_waiver::RULE.since,
    no_name::RULE.since,
    no_restyle::RULE.since,
    no_size::RULE.since,
    old_kind::RULE.since,
    overflow::RULE.since,
    overlap::RULE.since,
    overlay_stack::RULE.since,
    placeholder::RULE.since,
    primary_twice::RULE.since,
    private_selector::RULE.since,
    raw_colour::RULE.since,
    seed_missing::RULE.since,
    sent_differs::RULE.since,
    shell_side_chrome::RULE.since,
    sibling_alignment::RULE.since,
    skill_stale::RULE.since,
    state_fixtures::RULE.since,
    sticky_budget::RULE.since,
    stream_no_id::RULE.since,
    summary_long::RULE.since,
    tap_empty::RULE.since,
    tap_target::RULE.since,
    text_wall::RULE.since,
    theme_stale::RULE.since,
    theme_unpinned::RULE.since,
    title_long::RULE.since,
    tone_unknown::RULE.since,
    tree::RULE.since,
    truncated::RULE.since,
    unanswered::RULE.since,
    unstable::RULE.since,
    untitled::RULE.since,
    unused_ignore::RULE.since,
]);

const fn newest(since: &[u16]) -> u16 {
    match since {
        [] => 0,
        [first, rest @ ..] => {
            let rest = newest(rest);
            if *first > rest {
                *first
            } else {
                rest
            }
        }
    }
}
