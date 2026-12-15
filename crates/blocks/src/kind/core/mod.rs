use serde::{Deserialize, Serialize};

use super::{AppBlock, Fields};

kinds! {
    screen { Screen(Screen) = "screen" }
    modal { Modal(Modal) = "modal", #[doc = "The modal kind under its older name, drawn the same way: write `modal` in a new screen."] Sheet(Modal) = "sheet" }
    section { Section(Section) = "section" }
    list { List(List) = "list" }
    row { Row(Row) = "row" }
    card { Card(Card) = "card" }
    choice { Choice(Choice) = "choice" }
    form { Form(Form) = "form", #[doc = "Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only."] Config(Form) = "config" }
    secret { Secret(Secret) = "secret" }
    run { Run(Run) = "run" }
    button { Button(Button) = "button" }
    chips { #[doc = "The choice kind's chips under their older name: write `choice` with its `name`."] Chips(Choice) = "chips" }
    stat { Stat(Stat) = "stat" }
    text { Text(Text) = "text" }
    images { Images(Images) = "images" }
    web { Web(Web) = "web" }
    diff { Diff(Diff) = "diff" }
    editor { Editor(Editor) = "editor" }
    scene { Scene(Scene) = "scene" }
    diagram { Diagram(Diagram) = "diagram" }
    composer { Composer(Composer) = "composer" }
    lines { Lines(Lines) = "lines" }
    prose { #[doc = "The text kind's parts under their older name: write `text` with the same `parts`."] Prose(Text) = "prose" }
    hero { Hero(Hero) = "hero" }
    media { Media(Media) = "media" }
    nav { Nav(Nav) = "nav", #[doc = "The nav kind's side nav under its older name: write `nav`."] Sidebar(Nav) = "sidebar" }
    island { Island(Island) = "island" }
    table { Table(Table) = "table" }
    steps { Steps(Steps) = "steps" }
    chart { Chart(Chart) = "chart" }
    toast { Toast(Toast) = "toast" }
    pages { Pages(Pages) = "pages" }
    timeline { Timeline(Timeline) = "timeline" }
    import { Import(Import) = "import" }
    message { Message(Message) = "message" }
    tool { Tool(Tool) = "tool" }
    boxplot { #[doc = "The chart kind's box plot under its older name: write `chart` with the word `box`."] Boxplot(Boxplot) = "boxplot" }
    heat { #[doc = "The chart kind's heat map under its older name: write `chart` with the word `heat`."] Heat(Heat) = "heat" }
    plot { #[doc = "The chart kind's plot under its older name: write `chart` with the word `plot`."] Plot(Plot) = "plot" }
    glance { Glance(Glance) = "glance" }
    gauge { Gauge(Gauge) = "gauge" }
    terminal { Terminal(Terminal) = "terminal" }
    face { Face(Face) = "face" }
    keyrow { Keyrow(Keyrow) = "keyrow" }
    tokens { Tokens(Tokens) = "tokens" }
    alert { Alert(Alert) = "alert" }
    filter { Filter(Filter) = "filter" }
    skeleton { Skeleton(Skeleton) = "skeleton" }
    pagination { Pagination(Pagination) = "pagination" }
    tree { Tree(Tree) = "tree" }
    command { Command(Command) = "command" }
    carousel { Carousel(Carousel) = "carousel" }
    toolbar { Toolbar(Toolbar) = "toolbar" }
    hover_card { HoverCard(HoverCard) = "hover_card" }
}

olds! {
    boxplot { Boxplot = "boxplot" => "`chart` with `chart: \"box\"`", 4 }
    chips { Chips = "chips" => "`choice` with its `name`", 4 }
    heat { Heat = "heat" => "`chart` with `chart: \"heat\"`", 4 }
    nav { Sidebar = "sidebar" => "`nav`", 4 }
    plot { Plot = "plot" => "`chart` with `chart: \"plot\"`", 4 }
    prose { Prose = "prose" => "`text` with the same `parts`", 4 }
    steps { Steps = "steps" . "bars" => "a `section` of rows, each with its `bar`", 4 }
}

fit! { Modal, Secret, Run, Button, Images, Web, Diff, Editor, Scene, Diagram, Composer, Hero, Media, Island, Toast, Pages, Import, Tool, Heat, Glance, Face, Keyrow }
