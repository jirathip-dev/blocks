import type { Kind } from "./types.ts";

export type Hook = { variant: string | null; parts: readonly string[] };

export const hooks: Record<Kind, Hook> = {
    screen: { variant: null, parts: ["title", "badge", "figure", "actions"] },
    modal: { variant: "variant", parts: ["title", "actions"] },
    sheet: { variant: "variant", parts: ["title", "actions"] },
    section: { variant: null, parts: [] },
    list: { variant: null, parts: [] },
    row: { variant: "style", parts: ["title", "subtitle", "badge", "value", "figure", "actions"] },
    card: { variant: "kind", parts: ["title", "subtitle", "badge", "actions"] },
    choice: { variant: null, parts: [] },
    form: { variant: null, parts: [] },
    config: { variant: null, parts: [] },
    secret: { variant: null, parts: [] },
    run: { variant: null, parts: [] },
    button: { variant: "style", parts: ["actions"] },
    chips: { variant: null, parts: [] },
    stat: { variant: null, parts: ["value", "figure"] },
    text: { variant: "style", parts: [] },
    images: { variant: "size", parts: [] },
    web: { variant: null, parts: [] },
    diff: { variant: null, parts: [] },
    editor: { variant: null, parts: [] },
    scene: { variant: null, parts: [] },
    diagram: { variant: null, parts: ["title"] },
    composer: { variant: "look", parts: [] },
    lines: { variant: null, parts: [] },
    prose: { variant: null, parts: [] },
    hero: { variant: "layout", parts: ["title", "subtitle", "actions"] },
    media: { variant: null, parts: [] },
    nav: { variant: null, parts: [] },
    sidebar: { variant: null, parts: [] },
    island: { variant: null, parts: [] },
    table: { variant: null, parts: ["title"] },
    steps: { variant: null, parts: ["title"] },
    chart: { variant: null, parts: ["title"] },
    toast: { variant: null, parts: ["title"] },
    pages: { variant: null, parts: ["title"] },
    timeline: { variant: null, parts: ["title"] },
    import: { variant: null, parts: ["title"] },
    message: { variant: "role", parts: ["actions"] },
    tool: { variant: "state", parts: [] },
    boxplot: { variant: null, parts: ["title"] },
    heat: { variant: null, parts: ["title"] },
    plot: { variant: null, parts: ["title"] },
    glance: { variant: null, parts: ["title", "subtitle", "value", "figure"] },
    gauge: { variant: null, parts: ["title", "value"] },
    terminal: { variant: null, parts: ["title"] },
    face: { variant: null, parts: [] },
    keyrow: { variant: null, parts: [] },
    tokens: { variant: null, parts: [] },
    alert: { variant: null, parts: ["title", "actions"] },
    filter: { variant: null, parts: [] },
    skeleton: { variant: null, parts: [] },
    pagination: { variant: null, parts: [] },
    tree: { variant: null, parts: ["title"] },
    command: { variant: null, parts: [] },
    carousel: { variant: null, parts: [] },
    toolbar: { variant: null, parts: [] },
    hover_card: { variant: null, parts: ["title", "subtitle", "badge", "figure", "actions"] },
};

export const roles: Record<string, string> = { modal: "dialog", sheet: "dialog", section: "region", form: "form", config: "form", nav: "navigation", chart: "figure", plot: "figure", toast: "status", message: "article", sidebar: "navigation", heat: "figure", boxplot: "figure", glance: "status", terminal: "log", face: "img", keyrow: "toolbar", filter: "region", alert: "status", skeleton: "status", pagination: "navigation", carousel: "region", toolbar: "toolbar" };

export const names = ["label", "title", "header", "question", "alt", "file", "command", "placeholder", "name"] as const;

export const hosts: Record<string, string> = { screen: "blocks", carousel: "blocks", modal: "blocks", sheet: "blocks", section: "blocks", card: "blocks", message: "blocks", tool: "blocks", list: "rows", scene: "lanes", row: "rounds", table: "rows", tokens: "rows", hover_card: "blocks", steps: "blocks" };

export const walked = ["blocks", "rows", "buttons", "rounds", "lanes"] as const;

export const finishes = ["surface", "tint", "button", "mark", "gauge", "kind-label", "header-label", "group-label", "section-label", "title-label", "button-label", "chip-label", "back-label", "said-label", "picked-label", "screen-label"] as const;
