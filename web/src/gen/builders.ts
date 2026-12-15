import type { Alert, Block, Boxplot, Button, Card, Carousel, Chart, Choice, Command, Composer, Diagram, Diff, Editor, Expr, Face, Filter, Form, Gauge, Glance, Heat, Hero, HoverCard, Images, Import, Island, Keyrow, Kind, Lines, List, Match, Media, Message, Modal, Nav, Pages, Pagination, Plot, Row, Run, Scene, Screen, Secret, Section, Skeleton, Stat, Steps, Table, Terminal, Text, Timeline, Toast, Tokens, Tool, Toolbar, Tree, Web } from "./types.ts";

export type Of<K extends Kind> = Extract<Block, { type: K }>;

export const screen = (fields: Screen): Of<"screen"> => ({ type: "screen", ...fields });
export const modal = (fields: Modal): Of<"modal"> => ({ type: "modal", ...fields });
export const sheet = (fields: Modal): Of<"sheet"> => ({ type: "sheet", ...fields });
export const section = (fields: Section): Of<"section"> => ({ type: "section", ...fields });
export const list = (fields: List): Of<"list"> => ({ type: "list", ...fields });
export const row = (fields: Row): Of<"row"> => ({ type: "row", ...fields });
export const card = (fields: Card): Of<"card"> => ({ type: "card", ...fields });
export const choice = (fields: Choice): Of<"choice"> => ({ type: "choice", ...fields });
export const form = (fields: Form): Of<"form"> => ({ type: "form", ...fields });
export const config = (fields: Form): Of<"config"> => ({ type: "config", ...fields });
export const secret = (fields: Secret): Of<"secret"> => ({ type: "secret", ...fields });
export const run = (fields: Run): Of<"run"> => ({ type: "run", ...fields });
export const button = (fields: Button): Of<"button"> => ({ type: "button", ...fields });
export const chips = (fields: Choice): Of<"chips"> => ({ type: "chips", ...fields });
export const stat = (fields: Stat): Of<"stat"> => ({ type: "stat", ...fields });
export const text = (fields: Text): Of<"text"> => ({ type: "text", ...fields });
export const images = (fields: Images): Of<"images"> => ({ type: "images", ...fields });
export const web = (fields: Web): Of<"web"> => ({ type: "web", ...fields });
export const diff = (fields: Diff): Of<"diff"> => ({ type: "diff", ...fields });
export const editor = (fields: Editor): Of<"editor"> => ({ type: "editor", ...fields });
export const scene = (fields: Scene): Of<"scene"> => ({ type: "scene", ...fields });
export const diagram = (fields: Diagram): Of<"diagram"> => ({ type: "diagram", ...fields });
export const composer = (fields: Composer): Of<"composer"> => ({ type: "composer", ...fields });
export const lines = (fields: Lines): Of<"lines"> => ({ type: "lines", ...fields });
export const prose = (fields: Text): Of<"prose"> => ({ type: "prose", ...fields });
export const hero = (fields: Hero): Of<"hero"> => ({ type: "hero", ...fields });
export const media = (fields: Media): Of<"media"> => ({ type: "media", ...fields });
export const nav = (fields: Nav): Of<"nav"> => ({ type: "nav", ...fields });
export const sidebar = (fields: Nav): Of<"sidebar"> => ({ type: "sidebar", ...fields });
export const island = (fields: Island): Of<"island"> => ({ type: "island", ...fields });
export const table = (fields: Table): Of<"table"> => ({ type: "table", ...fields });
export const steps = (fields: Steps): Of<"steps"> => ({ type: "steps", ...fields });
export const chart = (fields: Chart): Of<"chart"> => ({ type: "chart", ...fields });
export const toast = (fields: Toast): Of<"toast"> => ({ type: "toast", ...fields });
export const pages = (fields: Pages): Of<"pages"> => ({ type: "pages", ...fields });
export const timeline = (fields: Timeline): Of<"timeline"> => ({ type: "timeline", ...fields });
export const import_ = (fields: Import): Of<"import"> => ({ type: "import", ...fields });
export const message = (fields: Message): Of<"message"> => ({ type: "message", ...fields });
export const tool = (fields: Tool): Of<"tool"> => ({ type: "tool", ...fields });
export const boxplot = (fields: Boxplot): Of<"boxplot"> => ({ type: "boxplot", ...fields });
export const heat = (fields: Heat): Of<"heat"> => ({ type: "heat", ...fields });
export const plot = (fields: Plot): Of<"plot"> => ({ type: "plot", ...fields });
export const glance = (fields: Glance): Of<"glance"> => ({ type: "glance", ...fields });
export const gauge = (fields: Gauge): Of<"gauge"> => ({ type: "gauge", ...fields });
export const terminal = (fields: Terminal): Of<"terminal"> => ({ type: "terminal", ...fields });
export const face = (fields: Face): Of<"face"> => ({ type: "face", ...fields });
export const keyrow = (fields: Keyrow): Of<"keyrow"> => ({ type: "keyrow", ...fields });
export const tokens = (fields: Tokens): Of<"tokens"> => ({ type: "tokens", ...fields });
export const alert = (fields: Alert): Of<"alert"> => ({ type: "alert", ...fields });
export const filter = (fields: Filter): Of<"filter"> => ({ type: "filter", ...fields });
export const skeleton = (fields: Skeleton): Of<"skeleton"> => ({ type: "skeleton", ...fields });
export const pagination = (fields: Pagination): Of<"pagination"> => ({ type: "pagination", ...fields });
export const tree_ = (fields: Tree): Of<"tree"> => ({ type: "tree", ...fields });
export const command = (fields: Command): Of<"command"> => ({ type: "command", ...fields });
export const carousel = (fields: Carousel): Of<"carousel"> => ({ type: "carousel", ...fields });
export const toolbar = (fields: Toolbar): Of<"toolbar"> => ({ type: "toolbar", ...fields });
export const hoverCard = (fields: HoverCard): Of<"hover_card"> => ({ type: "hover_card", ...fields });

export const expr = {
  get: (v: string): Expr => ({ get: v }),
  not: (v: Expr): Expr => ({ not: v }),
  all: (...v: Expr[]): Expr => ({ all: v }),
  any: (...v: Expr[]): Expr => ({ any: v }),
  eq: (...v: Expr[]): Expr => ({ eq: v }),
  lt: (...v: Expr[]): Expr => ({ lt: v }),
  len: (v: Expr): Expr => ({ len: v }),
  has: (...v: Expr[]): Expr => ({ has: v }),
  is: (v: Match): Expr => ({ is: v }),
  add: (...v: Expr[]): Expr => ({ add: v }),
  sub: (...v: Expr[]): Expr => ({ sub: v }),
  mul: (...v: Expr[]): Expr => ({ mul: v }),
  div: (...v: Expr[]): Expr => ({ div: v }),
  cat: (...v: Expr[]): Expr => ({ cat: v }),
  pick: (...v: Expr[]): Expr => ({ pick: v }),
};
