export declare const schemaVersion = 3;
export type Frame = {
    from?: number | null;
    k: string;
    ops?: Op[] | null;
    rev: number;
    screen?: Block | null;
};
export type Accept = "image" | "pdf" | "sheet";
export type Accessory = "chevron" | "none";
export type Act = {
    action?: string | null;
    confirm?: Confirm | null;
    enabled?: Expr | null;
    form?: string | null;
    haptic?: Haptic | null;
    icon?: string | null;
    kbd?: string[] | null;
    label: string;
    menu?: Act[] | null;
    pressed?: boolean | null;
    style?: ButtonStyle | null;
    tap?: Tap | null;
    tone?: Tone | null;
    values?: Record<string, unknown> | null;
};
export type Action = {
    action: string;
    block?: string | null;
    screen: string;
    values?: Record<string, unknown> | null;
};
export type Activity = {
    phrase: string;
    shimmer?: boolean | null;
    since: string;
};
export type Affix = string | AffixPart;
export type AffixPart = {
    icon?: string | null;
    kbd?: string[] | null;
    text?: string | null;
};
export type Alert = {
    actions?: Act[] | null;
    body?: string | null;
    dismiss?: AlertDismiss | null;
    icon?: string | null;
    id?: string | null;
    show?: Expr | null;
    title: string;
    tone?: AlertTone | null;
};
export type AlertDismiss = boolean | string;
export type AlertTone = "info" | "ok" | "warn" | "bad";
export type Align = "start" | "end";
export type Answer = {
    close?: boolean | null;
    open?: string | null;
    ops?: Op[] | null;
    toast?: Toast | null;
};
export type AppBlock = {
    fallback?: Fallback | null;
    id?: string | null;
    type: string;
};
export type Attachment = {
    name: string;
    src?: string | null;
    tap: Tap;
};
export type Autosave = {
    action: string;
    state?: SaveState | null;
    version?: string | null;
    wait?: number | null;
};
export type AxisScale = "number" | "time";
export type BackdropFrames = {
    blink?: string | null;
    faces?: Facing | null;
    looks?: BackdropLook[] | null;
    rest: string;
};
export type BackdropItem = {
    at: BackdropSpot;
    compact?: BackdropSpot | null;
    depth: number;
    image: BackdropFrames;
    land?: BackdropLand | null;
};
export type BackdropLand = {
    on: string;
    x: number;
};
export type BackdropLayer = {
    items: BackdropItem[];
    label: string;
};
export type BackdropLook = {
    src: string;
    toward: Toward;
};
export type BackdropSpot = {
    x: number;
    y: number;
};
export type Band = {
    blocks?: Block[] | null;
    header?: string | null;
    id: string;
    rows?: SceneRow[] | null;
    type: string;
};
export type Bar = {
    label: string;
    sub?: string | null;
    tone?: Tone | null;
    value: number;
};
export type BarSeries = SeriesColour | SeriesColour[];
export type BarToken = {
    avatar?: string | null;
    color?: SeriesColour | null;
    id: string;
    name: string;
};
export type Block = ({
    type: "screen";
} & Screen) | ({
    type: "modal";
} & Modal) | ({
    type: "sheet";
} & Modal) | ({
    type: "section";
} & Section) | ({
    type: "list";
} & List) | ({
    type: "row";
} & Row) | ({
    type: "card";
} & Card) | ({
    type: "choice";
} & Choice) | ({
    type: "form";
} & Form) | ({
    type: "config";
} & Form) | ({
    type: "secret";
} & Secret) | ({
    type: "run";
} & Run) | ({
    type: "button";
} & Button) | ({
    type: "chips";
} & Choice) | ({
    type: "stat";
} & Stat) | ({
    type: "text";
} & Text) | ({
    type: "images";
} & Images) | ({
    type: "web";
} & Web) | ({
    type: "diff";
} & Diff) | ({
    type: "editor";
} & Editor) | ({
    type: "scene";
} & Scene) | ({
    type: "diagram";
} & Diagram) | ({
    type: "composer";
} & Composer) | ({
    type: "lines";
} & Lines) | ({
    type: "prose";
} & Text) | ({
    type: "hero";
} & Hero) | ({
    type: "media";
} & Media) | ({
    type: "nav";
} & Nav) | ({
    type: "sidebar";
} & Nav) | ({
    type: "island";
} & Island) | ({
    type: "table";
} & Table) | ({
    type: "steps";
} & Steps) | ({
    type: "chart";
} & Chart) | ({
    type: "toast";
} & Toast) | ({
    type: "pages";
} & Pages) | ({
    type: "timeline";
} & Timeline) | ({
    type: "import";
} & Import) | ({
    type: "message";
} & Message) | ({
    type: "tool";
} & Tool) | ({
    type: "boxplot";
} & Boxplot) | ({
    type: "heat";
} & Heat) | ({
    type: "plot";
} & Plot) | ({
    type: "glance";
} & Glance) | ({
    type: "gauge";
} & Gauge) | ({
    type: "terminal";
} & Terminal) | ({
    type: "face";
} & Face) | ({
    type: "keyrow";
} & Keyrow) | ({
    type: "tokens";
} & Tokens) | ({
    type: "alert";
} & Alert) | ({
    type: "filter";
} & Filter) | ({
    type: "skeleton";
} & Skeleton) | ({
    type: "pagination";
} & Pagination) | ({
    type: "tree";
} & Tree) | ({
    type: "command";
} & Command) | ({
    type: "carousel";
} & Carousel) | ({
    type: "toolbar";
} & Toolbar) | ({
    type: "hover_card";
} & HoverCard) | (AppBlock & {
    [key: string]: unknown;
});
export type Bound = {
    get: string;
};
export type Boxplot = {
    axis: string;
    boxes: PlotBox[];
    empty?: string | null;
    id?: string | null;
    selected?: string | null;
    show?: Expr | null;
    tap?: Tap | null;
    title: string;
    unit?: string | null;
};
export type BulkAction = {
    action: string;
    bad?: boolean | null;
    label: string;
};
export type Button = {
    action?: string | null;
    confirm?: Confirm | null;
    enabled?: Expr | null;
    form?: string | null;
    group?: string | null;
    hint?: string | null;
    icon?: string | null;
    icon_only?: boolean | null;
    id?: string | null;
    kbd?: string[] | null;
    label: string;
    menu?: Act[] | null;
    pressed?: boolean | null;
    show?: Expr | null;
    style?: ButtonStyle | null;
    tap?: Tap | null;
    values?: Record<string, unknown> | null;
};
export type ButtonStyle = "primary" | "plain" | "destructive";
export type ButtonsAt = "footer" | "header";
export type Bye = {
    why: Why;
};
export type Card = {
    avatars?: string[] | null;
    badge?: Label | null;
    badges?: Chip[] | null;
    blocks?: Block[] | null;
    buttons?: Block[] | null;
    buttons_at?: ButtonsAt | null;
    buttons_joined?: boolean | null;
    color?: string | null;
    divider?: boolean | null;
    dot?: Tone | null;
    fold?: Fold | null;
    front?: Block | null;
    id?: string | null;
    kind?: CardKind | null;
    menu?: Act[] | null;
    meta?: Shown | null;
    push?: boolean | null;
    show?: Expr | null;
    subtitle?: Toned | null;
    tap?: Tap | null;
    title?: string | null;
    tone?: Tone | null;
};
export type CardKind = "ask" | "run" | "secret" | "config" | "proposal";
export type Carousel = {
    blocks: Block[];
    empty?: string | null;
    id?: string | null;
    indicators?: CarouselIndicator | null;
    item_width?: CarouselWidth | null;
    label?: string | null;
    peek?: boolean | null;
    show?: Expr | null;
};
export type CarouselIndicator = "none" | "dots" | "counter";
export type CarouselWidth = "compact" | "medium" | "wide" | "full";
export type CascaderField = {
    badge?: Label | null;
    change_on_select?: boolean | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    clear?: boolean | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    options: CascaderOption[];
    path_separator?: string | null;
    placeholder?: string | null;
    search?: boolean | null;
    show?: Expr | null;
    value?: string[] | null;
    was?: string | null;
};
export type CascaderOption = {
    children?: CascaderOption[] | null;
    disabled?: boolean | null;
    icon?: string | null;
    label: string;
    value: string;
};
export type Cell = string | number | number[] | Label | boolean | Act | DressedCell;
export type CellAlign = "auto" | "start" | "center" | "end";
export type CellBadge = {
    hint?: string | null;
    text: string;
    tone?: Tone | null;
};
export type CellValue = string | number | number[] | Label | boolean | Act;
export type Chart = ({
    chart: "plot";
} & Plot) | ({
    chart: "box";
} & Boxplot) | ({
    chart: "heat";
} & Heat) | Named;
export type ChartFormat = "count" | "money" | "percent";
export type ChartKind = "bar" | "stacked" | "line" | "combo" | "donut";
export type Check = {
    ok: Expr;
    say: string;
};
export type Child = Block | Lane | Round | TableRow;
export type Chip = {
    color?: string | null;
    glyph?: string | null;
    mono?: boolean | null;
    popover?: Popover | null;
    tap?: Tap | null;
    text: Shown;
    tone?: Tone | null;
};
export type Choice = {
    across?: boolean | null;
    action?: string | null;
    default?: ChoiceDefault | null;
    id?: string | null;
    layout?: ChoiceLayout | null;
    mode?: ChoiceMode | null;
    multi?: boolean | null;
    name?: string | null;
    options: ChoiceOption[];
    other?: Other | null;
    question?: string | null;
    recommended?: string | null;
    selected?: Picked | null;
    settled?: Settled | null;
    show?: Expr | null;
    style?: ChoiceStyle | null;
    values?: Record<string, unknown> | null;
};
export type ChoiceDefault = {
    label?: string | null;
    until: string;
    value: string;
};
export type ChoiceLayout = "cards" | "chips";
export type ChoiceMode = "send" | "fill";
export type ChoiceOption = {
    acts?: Act[] | null;
    badge?: Label | null;
    confirm?: Confirm | null;
    icon?: string | null;
    image?: string | null;
    label: string;
    muted?: Muted | null;
    src?: string | null;
    subtitle?: string | null;
    tap?: Tap | null;
    tone?: Tone | null;
    value: string;
    values?: Record<string, unknown> | null;
};
export type ChoiceStyle = "follow_up";
export type ColourField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    palette?: SeriesHue[] | null;
    show?: Expr | null;
    value?: SeriesHue | null;
    was?: string | null;
};
export type Column = {
    align?: Align | null;
    currency?: string | null;
    digits?: number | null;
    edit?: boolean | null;
    era?: Era | null;
    facet?: boolean | null;
    fill?: ColumnFill | null;
    hide?: boolean | null;
    highlight?: boolean | null;
    id: string;
    kind: ColumnKind;
    label: string;
    max?: number | null;
    options?: PickOption[] | null;
    phone?: PhonePart | null;
    pin?: Align | null;
    sort?: boolean | null;
    tone?: Tone | null;
    total?: Total | null;
    unit?: string | null;
    width?: number | null;
};
export type ColumnBand = {
    columns: string[];
    label: string;
};
export type ColumnFill = boolean | FillScope;
export type ColumnKind = "text" | "number" | "money" | "date" | "tone" | "bar" | "spark" | "check" | "pick" | "act";
export type Command = {
    empty?: EmptyState | null;
    footer?: CommandHint[] | null;
    groups: CommandGroup[];
    id?: string | null;
    placeholder?: string | null;
    query?: string | null;
    show?: Expr | null;
};
export type CommandGroup = {
    heading?: string | null;
    items: CommandItem[];
};
export type CommandHint = {
    kbd: string[];
    label: string;
};
export type CommandItem = {
    badge?: Label | null;
    disabled?: boolean | null;
    icon?: string | null;
    id: string;
    keywords?: string[] | null;
    label: string;
    shortcut?: string[] | null;
    subtitle?: string | null;
    tap?: Tap | null;
};
export type Composer = {
    action: string;
    acts?: Record<string, string> | null;
    add?: Act | null;
    caret?: SeriesColour | null;
    chips?: ComposerChip[] | null;
    dictating?: Dictating | null;
    id?: string | null;
    label?: string | null;
    look?: ComposerLook | null;
    placeholder?: string | null;
    queued?: Queued[] | null;
    show?: Expr | null;
    values?: Record<string, unknown> | null;
    working?: Working | null;
};
export type ComposerChip = {
    all: string[];
    cur?: string | null;
    icon?: string | null;
    name: string;
};
export type ComposerLook = "box" | "pill";
export type Confirm = {
    destructive?: boolean | null;
    message?: string | null;
    ok?: string | null;
    title: string;
};
export type CursorShape = "block" | "bar" | "underline";
export type CustomPreset = {
    label: string;
    value: string;
};
export type DateField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    max?: string | null;
    min?: string | null;
    name: string;
    open?: boolean | null;
    presets?: DatePreset[] | null;
    range?: boolean | null;
    show?: Expr | null;
    today?: boolean | null;
    value?: string | null;
    was?: string | null;
};
export type DatePreset = DatePresetToken | CustomPreset;
export type DatePresetToken = "today" | "yesterday" | "last-7-days" | "last-30-days" | "this-month" | "last-month" | "this-quarter";
export type DaySpan = {
    end: string;
    id?: string | null;
    row?: string | null;
    start: string;
};
export type Density = "default" | "compact";
export type Diagram = {
    counts?: Record<string, number> | null;
    edges?: DiagramEdge[] | null;
    id?: string | null;
    layout?: DiagramLayout | null;
    nodes?: Nodes | null;
    selected?: string | null;
    show?: Expr | null;
    source: string;
    title?: string | null;
};
export type DiagramEdge = {
    from: string;
    to: string;
};
export type DiagramLayout = "states" | "layers";
export type Dictating = {
    heard?: string | null;
    level?: number | null;
    send: string;
    stop: string;
};
export type Diff = {
    added?: number | null;
    file: string;
    folded?: boolean | null;
    from?: string | null;
    hunks: Hunk[];
    id?: string | null;
    removed?: number | null;
    show?: Expr | null;
    status?: DiffStatus | null;
    summary?: string | null;
    trimmed?: DiffTrim | null;
};
export type DiffStatus = "modified" | "added" | "deleted" | "renamed" | "binary";
export type DiffTrim = "lockfile" | "generated" | "too-big";
export type DressedCell = {
    badge?: CellBadge | null;
    sub?: string | null;
    value: CellValue;
};
export type Editor = {
    action: string;
    errors?: LineError[] | null;
    first?: number | null;
    id?: string | null;
    name: string;
    show?: Expr | null;
    text: string;
};
export type EmptyState = string | RichEmpty;
export type Era = "ce" | "be";
export type ExportFormat = "csv" | "xlsx";
export type Expr = {
    get: string;
} | {
    not: Expr;
} | {
    all: Expr[];
} | {
    any: Expr[];
} | {
    eq: Expr[];
} | {
    lt: Expr[];
} | {
    len: Expr;
} | {
    has: Expr[];
} | {
    is: Match;
} | {
    add: Expr[];
} | {
    sub: Expr[];
} | {
    mul: Expr[];
} | {
    div: Expr[];
} | {
    cat: Expr[];
} | {
    pick: Expr[];
} | Lit;
export type Face = {
    face?: FaceName | null;
    id?: string | null;
    name: string;
    show?: Expr | null;
    state?: LaneState | null;
};
export type FaceName = "kook" | "owo" | "zap" | "tin" | "bit" | "dj" | "moss" | "cat";
export type Facing = "left" | "right";
export type Fallback = {
    subtitle?: string | null;
    tap?: Tap | null;
    title: string;
};
export type Field = ({
    type: "text";
} & TextField) | ({
    type: "toggle";
} & ToggleField) | ({
    type: "picker";
} & PickerField) | ({
    type: "secret";
} & SecretField) | ({
    type: "search";
} & SearchField) | ({
    type: "upload";
} & UploadField) | ({
    type: "scan";
} & ScanField) | ({
    type: "slider";
} & SliderField) | ({
    type: "tick";
} & TickField) | ({
    type: "date";
} & DateField) | ({
    type: "time";
} & TimeField) | ({
    type: "colour";
} & ColourField) | ({
    type: "signature";
} & SignatureField) | ({
    type: "number";
} & NumberField) | ({
    type: "cascader";
} & CascaderField) | (OtherField & {
    [key: string]: unknown;
});
export type FieldDefault = FieldValue | NamedDefault;
export type FieldDrawn = "native" | "plain" | "hidden";
export type FieldGroup = {
    fields: Field[];
    fold?: SectionFold | null;
    id?: string | null;
    label: string;
    meta?: string | null;
};
export type FieldNode = {
    drawn: FieldDrawn;
    label: string;
    name: string;
    role: string;
    type: string;
};
export type FieldValue = string | number | boolean;
export type Figure = {
    act?: string | null;
    avatar?: string | null;
    avatars?: Person[] | null;
    coat?: string | null;
    count?: number | null;
    grow?: string | null;
    icon?: string | null;
    issue?: number | null;
    limit?: number | null;
    load?: string | null;
    moment?: string | null;
    state?: Tone | null;
    swatch?: Swatch | null;
    tile?: FigureTile | null;
    tool?: string | null;
};
export type FigureTile = boolean | Tone;
export type FileLink = {
    name: string;
    src: string;
};
export type FileRef = {
    id: string;
    name?: string | null;
    src?: string | null;
};
export type FillScope = "group" | "all";
export type Filter = {
    action?: string | null;
    active?: FilterClause[] | null;
    count?: string | null;
    fields: FilterField[];
    id?: string | null;
    name?: string | null;
    placeholder?: string | null;
    query?: string | null;
    search?: boolean | null;
    show?: Expr | null;
};
export type FilterClause = {
    field: string;
    op: FilterOp;
    values: string[];
};
export type FilterField = {
    currency?: string | null;
    era?: Era | null;
    id: string;
    kind: FilterKind;
    label: string;
    ops?: FilterOp[] | null;
    options?: PickOption[] | null;
    placeholder?: string | null;
    unit?: string | null;
};
export type FilterKind = "pick" | "text" | "number" | "date" | "bool";
export type FilterOp = "is" | "is_not" | "contains" | "gt" | "lt" | "between";
export type Finding = {
    at: string;
    doc?: string | null;
    file: string;
    fix: string;
    fix_patch?: FixPatch | null;
    line?: number | null;
    message: string;
    rule: string;
    severity: Severity;
    steps?: string | null;
};
export type FixPatch = {
    after: string;
    before: string;
    diff?: string | null;
    file: string;
    line?: number | null;
    pointer?: string | null;
    summary: string;
};
export type Fold = {
    line: string;
    main?: FoldMain | null;
};
export type FoldMain = {
    action: string;
    block?: string | null;
    label: string;
    value?: string | null;
    values?: Record<string, unknown> | null;
};
export type Form = {
    action?: string | null;
    autosave?: Autosave | null;
    beside?: Act | null;
    columns?: number | null;
    fields?: Field[] | null;
    groups?: FieldGroup[] | null;
    id?: string | null;
    inline?: boolean | null;
    live?: boolean | null;
    more?: string | null;
    numpad?: boolean | null;
    show?: Expr | null;
    submit?: Submit | null;
};
export type Gauge = {
    empty?: string | null;
    id?: string | null;
    marks?: GaugeMark[] | null;
    show?: Expr | null;
    sides?: GaugeSide[] | null;
    title: string;
    value?: number | null;
};
export type GaugeMark = {
    at: number;
    label: string;
};
export type GaugeSide = {
    label: string;
    sub?: string | null;
    text?: string | null;
    value?: number | null;
};
export type Gesture = {
    action: string;
    enabled?: Expr | null;
    name: string;
};
export type Ghost = {
    opacity?: number | null;
    src: string;
};
export type Glance = {
    expanded?: GlanceBody | null;
    figure?: Figure | null;
    id?: string | null;
    leading?: GlanceSide | null;
    medium?: GlanceBody | null;
    show?: Expr | null;
    small?: GlanceBody | null;
    subtitle?: string | null;
    tap?: Tap | null;
    title: string;
    tone?: Tone | null;
    trailing?: GlanceSide | null;
    value?: Shown | null;
};
export type GlanceBody = {
    acts?: Act[] | null;
    foot?: string | null;
    line?: string | null;
    rows?: GlanceRow[] | null;
};
export type GlanceRow = {
    figure?: Figure | null;
    subtitle?: string | null;
    tap?: Tap | null;
    title: string;
    tone?: Tone | null;
    value?: Shown | null;
};
export type GlanceSide = {
    figure?: Figure | null;
    text?: Shown | null;
    tone?: Tone | null;
};
export type GroupHead = {
    label: string;
    meta?: string | null;
};
export type Handler = "answers" | "fails" | "waits";
export type Haptic = "light" | "success" | "warning" | "heavy";
export type Have = {
    k: string;
    rev?: number | null;
};
export type HeaderLook = "bar" | "floating";
export type Heat = {
    columns: string[];
    edges?: HeatEdges | null;
    empty?: string | null;
    grid: HeatRow[];
    id?: string | null;
    lang?: string | null;
    scale?: HeatScale | null;
    selected?: HeatPick | null;
    show?: Expr | null;
    tap?: Tap | null;
    title: string;
    tone?: HeatTone | null;
};
export type HeatCell = {
    label?: string | null;
    value?: number | null;
};
export type HeatEdges = "steps" | "ends";
export type HeatPick = {
    column: string;
    row: string;
};
export type HeatRow = {
    cells: HeatCell[];
    name: string;
};
export type HeatScale = {
    max?: number | null;
    min?: number | null;
    unit?: string | null;
};
export type HeatTone = "info" | "ok" | "warn" | "bad" | "accent" | "mute";
export type Hello = {
    epoch: string;
    keys: number;
    sid: string;
    v: number;
};
export type Hero = {
    actions?: Act[] | null;
    backdrop?: BackdropLayer | null;
    id?: string | null;
    layout?: HeroLayout | null;
    logo?: string | null;
    media?: Media | null;
    show?: Expr | null;
    subtitle?: string | null;
    title: string;
    wordmark?: string | null;
};
export type HeroLayout = "start" | "center";
export type HoverCard = {
    actions?: Act[] | null;
    badge?: Label | null;
    blocks: Block[];
    dismiss?: HoverDismiss | null;
    figure?: Figure | null;
    id?: string | null;
    open?: HoverOpen | null;
    show?: Expr | null;
    side?: HoverSide | null;
    subtitle?: Toned | null;
    title?: string | null;
    trigger: Block;
};
export type HoverDismiss = {
    after_ms?: number | null;
    tap_outside?: boolean | null;
};
export type HoverOpen = "hover" | "tap";
export type HoverSide = "auto" | "top" | "bottom" | "start" | "end";
export type Hunk = {
    at: string;
    lines: string[];
    new?: number | null;
    old?: number | null;
};
export type Image = {
    alt?: string | null;
    badge?: Label | null;
    caption?: string | null;
    src: string;
};
export type ImageSize = "small" | "large";
export type Images = {
    id?: string | null;
    items: Image[];
    show?: Expr | null;
    size?: ImageSize | null;
};
export type Import = {
    accept?: string[] | null;
    action?: string | null;
    columns: ImportColumn[];
    done?: ImportDone | null;
    error?: string | null;
    id?: string | null;
    into?: string | null;
    mb?: number | null;
    read?: string | null;
    refused?: ImportRow[] | null;
    sheet?: ImportSheet | null;
    show?: Expr | null;
    template?: FileLink | null;
    title: string;
};
export type ImportColumn = {
    key: string;
    label: string;
    required?: boolean | null;
    type?: ImportType | null;
    values?: string[] | null;
};
export type ImportDone = {
    count: number;
    file?: FileLink | null;
    left?: number | null;
};
export type ImportFile = {
    id: string;
    name: string;
    rows: number;
    sheet?: string | null;
    sheets?: string[] | null;
    size?: number | null;
};
export type ImportRow = {
    bad?: Record<string, string> | null;
    cells: Record<string, string>;
    n: number;
};
export type ImportSheet = {
    bad?: ImportRow[] | null;
    file: ImportFile;
    headers: string[];
    map: Record<string, string>;
    rows: ImportRow[];
};
export type ImportType = "text" | "number" | "money" | "date" | "choice";
export type Island = {
    events?: string[] | null;
    fallback: Fallback;
    id?: string | null;
    name: string;
    props?: Record<string, unknown> | null;
    show?: Expr | null;
    size?: IslandSize | null;
};
export type IslandSize = {
    aspect?: string | null;
    height?: number | null;
    width?: number | null;
};
export type KeyFrom = "keyboard" | "row";
export type KeyState = {
    gone?: number | null;
    k: string;
    ops?: Op[] | null;
    rev?: number | null;
    screen?: Block | null;
};
export type Keyboard = "default" | "url" | "number";
export type Keyrow = {
    action: string;
    id?: string | null;
    show?: Expr | null;
};
export type Label = {
    glyph?: string | null;
    hits?: number[][] | null;
    mono?: boolean | null;
    popover?: Popover | null;
    text: Shown;
    tone?: Tone | null;
};
export type Lane = {
    id: string;
    since?: string | null;
    stage?: string | null;
    state: LaneState;
    tap?: Tap | null;
    title: string;
    tool?: string | null;
};
export type LaneState = "working" | "needs" | "done" | "idle" | "fail" | "merged";
export type Lang = "en" | "th";
export type LineError = {
    line: number;
    message: string;
};
export type LineItem = {
    blocks?: Block[] | null;
    id: string;
    kind?: LineKind | null;
    menu?: Act[] | null;
    open?: boolean | null;
    parent?: string | null;
    values: Record<string, unknown>;
};
export type LineKind = "item" | "note";
export type Lines = {
    action?: string | null;
    add?: string | null;
    autosave?: Autosave | null;
    balance?: string[] | null;
    calc?: Record<string, Expr> | null;
    columns: Field[];
    detail?: Field[] | null;
    empty?: string | null;
    errors?: RowError[] | null;
    id?: string | null;
    items: LineItem[];
    label?: string | null;
    max?: number | null;
    min?: number | null;
    name: string;
    scale?: number | null;
    show?: Expr | null;
    submit?: Submit | null;
    sum?: string[] | null;
};
export type Link = {
    label: string;
    tap: Tap;
};
export type List = {
    across?: boolean | null;
    columns?: number | null;
    density?: Density | null;
    empty?: EmptyState | null;
    id?: string | null;
    more?: More | null;
    reorder?: Gesture | null;
    rows: Block[];
    show?: Expr | null;
    style?: ListStyle | null;
    virtualize?: boolean | null;
};
export type ListStyle = "feed" | "pairs" | "sources";
export type Lit = null | boolean | number | string;
export type Load = "calm" | "busy" | "held";
export type Locale = {
    era?: Era | null;
    lang?: Lang | null;
    today?: string | null;
};
export type Mark = {
    at: number[];
    fixed?: boolean | null;
    group?: string | null;
    id: string;
    kind: MarkKind;
    path?: number[][] | null;
    text?: string | null;
    to?: number[] | null;
    tone?: Tone | null;
};
export type MarkKind = "arrow" | "box" | "ellipse" | "text" | "pin" | "highlight" | "line";
export type MarkTool = MarkKind | NamedTool;
export type Match = {
    pattern: Pattern;
    value: Expr;
};
export type Media = {
    alt: string;
    caption?: string | null;
    draw?: Gesture | null;
    height: number;
    hint?: boolean | null;
    id?: string | null;
    marks?: Mark[] | null;
    move?: Gesture | null;
    poster?: string | null;
    remove?: Removal | null;
    show?: Expr | null;
    src: string;
    stretch?: Gesture | null;
    tools?: MarkTool[] | null;
    video?: boolean | null;
    width: number;
};
export type Message = {
    activity?: Activity | null;
    arriving?: boolean | null;
    avatar?: string | null;
    blocks?: Block[] | null;
    color?: SeriesColour | null;
    files?: Attachment[] | null;
    id?: string | null;
    look?: MessageLook | null;
    menu?: Act[] | null;
    mood?: Mood | null;
    name: string;
    react?: string | null;
    reactions?: Reaction[] | null;
    role: Role;
    show?: Expr | null;
    tap?: Tap | null;
    time?: string | null;
};
export type MessageLook = "default" | "group";
export type Modal = {
    actions?: Act[] | null;
    blocks: Block[];
    busy?: boolean | null;
    cancel?: string | null;
    close?: string | null;
    destructive?: boolean | null;
    done?: Submit | null;
    drag?: boolean | null;
    id?: string | null;
    locale?: Locale | null;
    message?: string | null;
    meta?: string | null;
    ok?: string | null;
    phone?: ModalPhone | null;
    show?: Expr | null;
    size?: ModalSize | null;
    status?: Label | null;
    tab?: ModalTab | null;
    title: string;
    unsaved?: Confirm | null;
    variant?: ModalVariant | null;
};
export type ModalBox = {
    at?: ModalEdge | null;
    h?: number | null;
    tall?: boolean | null;
    w?: number | null;
};
export type ModalEdge = "start" | "end";
export type ModalPhone = "full" | "sheet";
export type ModalScale = "standard" | "wide" | "full";
export type ModalSize = ModalScale | ModalBox;
export type ModalTab = {
    flag?: string | null;
    label: string;
    tone?: Tone | null;
};
export type ModalVariant = "dialog" | "alert" | "tool" | "side" | "full";
export type Mood = "idle" | "curious" | "busy" | "happy" | "needs-you";
export type More = string | Page;
export type Muted = {
    tap?: Tap | null;
};
export type Named = {
    chart: ChartKind;
    currency?: string | null;
    empty?: string | null;
    era?: Era | null;
    format?: ChartFormat | null;
    id?: string | null;
    lang?: string | null;
    move?: Gesture | null;
    selected?: string | null;
    series: Series[];
    show?: Expr | null;
    tap?: Tap | null;
    title: string;
    x: string[];
};
export type NamedDefault = {
    label?: string | null;
    value: FieldValue;
};
export type NamedTool = {
    icon?: string | null;
    kind: MarkKind;
    label?: string | null;
};
export type Nav = {
    brand?: NavLink | null;
    empty?: string | null;
    footer?: NavFooter[] | null;
    groups: NavGroup[];
    id?: string | null;
    items?: NavCrumb[] | null;
    label: string;
    max_visible?: number | null;
    phone?: NavPhone | null;
    pinned?: boolean | null;
    show?: Expr | null;
    variant?: NavVariant | null;
};
export type NavBadge = {
    count: number;
    tone?: Tone | null;
};
export type NavCrumb = {
    icon?: string | null;
    label: string;
    tap?: Tap | null;
};
export type NavFooter = {
    badge?: NavBadge | null;
    current?: boolean | null;
    href?: string | null;
    icon?: string | null;
    image?: string | null;
    label: string;
    menu?: Act[] | null;
};
export type NavGroup = {
    links: NavItem[];
    title?: string | null;
    wide?: boolean | null;
};
export type NavItem = {
    badge?: NavBadge | null;
    children?: NavLink[] | null;
    current?: boolean | null;
    href?: string | null;
    icon?: string | null;
    image?: string | null;
    label: string;
    muted?: Muted | null;
    open?: boolean | null;
};
export type NavLink = {
    badge?: NavBadge | null;
    current?: boolean | null;
    href: string;
    icon?: string | null;
    image?: string | null;
    label: string;
    muted?: Muted | null;
};
export type NavPhone = "tabs" | "labelled" | "drawer";
export type NavVariant = "side" | "bar" | "trail";
export type Node = {
    chips?: string[] | null;
    coat?: string | null;
    id?: string | null;
    label?: string | null;
    limit?: string | null;
    look?: NodeLook | null;
    state?: Tone | null;
    tap?: Tap | null;
    value?: string | null;
};
export type NodeLook = "ghost" | "dim";
export type Nodes = Node[] | Record<string, Node>;
export type NumberField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    disabled?: boolean | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    max?: number | null;
    min?: number | null;
    name: string;
    open?: boolean | null;
    placeholder?: string | null;
    precision?: number | null;
    prefix?: string | null;
    read_only?: boolean | null;
    required?: boolean | null;
    show?: Expr | null;
    step?: number | null;
    suffix?: string | null;
    value?: number | null;
    was?: string | null;
};
export type OldFrame = {
    ops: Op[];
    seq: number;
};
export type Op = {
    op: "merge";
    fields: Record<string, unknown>;
    id: string;
} | {
    op: "insert";
    after?: string | null;
    before?: string | null;
    block: Child;
    into: string;
} | {
    op: "move";
    before?: string | null;
    id: string;
    into: string;
} | {
    op: "remove";
    id: string;
} | {
    op: "replace";
    block: Child;
    id: string;
} | {
    op: "append";
    id: string;
    keep?: number | null;
    parts?: Part[] | null;
    text?: string | null;
} | {
    op: "points";
    drop?: number | null;
    id: string;
    series: string;
    x: number[];
    y: number[];
} | ({
    op: "paint";
} & Paint) | {
    op: "badge";
    count: number;
} | {
    op: "dot";
    on: boolean;
} | {
    op: "screen";
    screen: Block;
};
export type Other = {
    for?: string | null;
    placeholder?: string | null;
};
export type OtherField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    type: string;
    was?: string | null;
};
export type Page = {
    action: string;
    cursor: string;
};
export type PageImage = {
    alt: string;
    height: number;
    src: string;
    width: number;
};
export type Pages = {
    fallback?: Fallback | null;
    file?: string | null;
    id?: string | null;
    note?: string | null;
    pages: PageImage[];
    show?: Expr | null;
    title?: string | null;
};
export type Pagination = {
    action?: string | null;
    id?: string | null;
    label?: string | null;
    name?: string | null;
    page: number;
    pages?: number | null;
    per_page?: number | null;
    show?: Expr | null;
    sizes?: number[] | null;
    tap?: Tap | null;
    total?: number | null;
    values?: Record<string, unknown> | null;
};
export type Paint = {
    cursor?: TermCursor | null;
    drop?: number | null;
    id: string;
    rows?: PaintRow[] | null;
    scrolled?: TermRow[] | null;
    size?: TermSize | null;
};
export type PaintRow = {
    at: number;
    runs: TermRun[];
};
export type Part = {
    part: "heading";
    level: number;
    spans: Span[];
} | {
    part: "para";
    spans: Span[];
} | {
    part: "list";
    depth?: number | null;
    items: Span[][];
    ordered: boolean;
    start?: number | null;
} | {
    part: "quote";
    spans: Span[];
} | {
    part: "code";
    first?: number | null;
    fold?: number | null;
    highlight?: number[] | null;
    lang?: string | null;
    line?: string | null;
    mark?: number | null;
    text: string;
} | {
    part: "rule";
} | {
    part: "table";
    align?: CellAlign[] | null;
    head: Span[][];
    rows: Span[][][];
};
export type Pattern = "filled" | "email" | "url" | "number";
export type Peak = {
    label: string;
    y: number;
};
export type Pending = {
    count: string;
    discard: Tap;
    review: Tap;
    text: string;
};
export type Person = {
    arriving?: boolean | null;
    image?: string | null;
    mood?: Mood | null;
    name: string;
};
export type PhonePart = "title" | "tag" | "value" | "meta" | "hide";
export type PickOption = {
    label: string;
    value: string;
};
export type Picked = string | string[];
export type PickerField = {
    as?: PickerLook | null;
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    clear?: boolean | null;
    create?: boolean | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    multi?: boolean | null;
    name: string;
    open?: boolean | null;
    options?: string[] | null;
    query?: string | null;
    search?: boolean | null;
    show?: Expr | null;
    value?: FieldValue | null;
    values?: string[] | null;
    was?: string | null;
};
export type PickerLook = "dropdown" | "segmented";
export type Plan = {
    banner?: string | null;
    out: string;
    runs: PlanRun[];
    theme?: PlanTheme | null;
};
export type PlanClock = {
    elapsed?: number | null;
    now: string;
};
export type PlanRun = {
    clock?: PlanClock | null;
    css: string[];
    kinds: string[];
    media?: string[] | null;
    name: string;
    probes: boolean;
    scheme?: PlanScheme | null;
    screen: string;
    scripts: string[];
    size: string;
    steps: Step[];
};
export type PlanScheme = "light" | "dark";
export type PlanTheme = {
    css: string;
    json: string;
};
export type Plot = {
    empty?: string | null;
    id?: string | null;
    peak?: Peak | null;
    series: Trace[];
    show?: Expr | null;
    target?: Target | null;
    title: string;
    window?: number | null;
    x?: PlotAxis | null;
    y?: PlotAxis | null;
};
export type PlotAxis = {
    label?: string | null;
    max?: number | null;
    min?: number | null;
    scale?: AxisScale | null;
    unit?: string | null;
};
export type PlotBox = {
    max: number;
    median: number;
    min: number;
    name: string;
    outliers?: number[] | null;
    q1: number;
    q3: number;
    tone?: Tone | null;
};
export type PointMove = {
    at: string;
    series: string;
    y: number;
};
export type Popover = {
    items: Label[];
    title?: string | null;
};
export type ProseKnobs = {
    flow?: number | null;
    leading?: number | null;
    preset?: ProsePreset | null;
    size?: number | null;
};
export type ProsePreset = "compact" | "body" | "doc";
export type ProseRhythm = ProsePreset | ProseKnobs;
export type Queued = {
    q: number;
    text: string;
};
export type Reaction = {
    count: number;
    emoji: string;
    mine?: boolean | null;
};
export type Removal = {
    action: string;
    confirm?: Confirm | null;
    enabled?: Expr | null;
    kinds?: MarkKind[] | null;
    name: string;
};
export type Report = {
    dropped: string[];
    sent: Action[];
    shots: string[];
    timings: Timings;
    worn?: Record<string, string[]> | null;
};
export type RichEmpty = {
    action?: Act | null;
    detail?: string | null;
    icon?: string | null;
    title: string;
    tone?: Tone | null;
};
export type Role = "agent" | "owner" | "system";
export type Round = {
    blocks?: Block[] | null;
    id: string;
    lane?: RoundLane | null;
    links?: Link[] | null;
    name: string;
    since?: string | null;
    state: LaneState;
    summary?: string | null;
    tap?: Tap | null;
};
export type RoundLane = {
    harness?: string | null;
    host?: string | null;
    lines?: string[] | null;
    model?: string | null;
    name?: string | null;
};
export type Row = {
    accessory?: Accessory | null;
    actor?: RowActor | null;
    badge?: Label | null;
    badges?: Chip[] | null;
    bar?: Bar | null;
    body?: string | null;
    button?: Act | null;
    buttons?: Act[] | null;
    buttons_joined?: boolean | null;
    cells?: Block[] | null;
    changed?: boolean | null;
    current?: boolean | null;
    detail?: Block[] | null;
    detail_label?: string | null;
    figure?: Figure | null;
    handle?: boolean | null;
    icon?: string | null;
    id?: string | null;
    indent?: number | null;
    key?: string | null;
    lifted?: boolean | null;
    menu?: Act[] | null;
    meta?: Toned[] | null;
    muted?: Muted | null;
    open?: boolean | null;
    peek?: Block[] | null;
    rail?: RowRail | null;
    rounds?: Round[] | null;
    show?: Expr | null;
    sticky?: boolean | null;
    style?: RowStyle | null;
    subtitle?: Toned | null;
    swipe?: Act[] | null;
    tap?: Tap | null;
    tick?: RowTick | null;
    time?: Shown | null;
    title?: string | null;
    tone?: Tone | null;
    unread?: boolean | null;
    value?: Shown | null;
};
export type RowActor = {
    avatar?: string | null;
    icon?: string | null;
    name: string;
};
export type RowDetail = {
    blocks: Block[];
    column?: string | null;
    open?: boolean | null;
};
export type RowError = {
    message?: string | null;
    name?: string | null;
    row?: string | null;
    tone?: RowTone | null;
};
export type RowRail = {
    label: string;
    sub?: string | null;
};
export type RowStyle = "link" | "destructive";
export type RowTick = {
    action?: string | null;
    checked?: boolean | null;
    disabled?: boolean | null;
    values?: Record<string, unknown> | null;
};
export type RowTone = "bad" | "warn";
export type Run = {
    action: string;
    command: string;
    dir?: string | null;
    id?: string | null;
    settled?: Settled | null;
    sha: string;
    show?: Expr | null;
    touches?: string | null;
    until?: string | null;
};
export type SaveState = "saved" | "dirty" | "saving" | "conflict";
export type ScanField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    file?: FileRef | null;
    label?: string | null;
    max?: number | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    was?: string | null;
};
export type Scene = {
    id?: string | null;
    label?: string | null;
    lanes?: Lane[] | null;
    load?: Load | null;
    repos?: SceneRepo[] | null;
    show?: Expr | null;
    weather?: Weather | null;
};
export type SceneRepo = {
    blocks: Band[];
    color?: string | null;
    id: string;
    subtitle?: string | null;
    title: string;
};
export type SceneRow = {
    blocked_by?: number | null;
    figure?: Figure | null;
    host?: string | null;
    id: string;
    needs?: number | null;
    subtitle?: string | null;
    tap?: Tap | null;
    title: string;
    tone?: Tone | null;
    value?: string | null;
};
export type Screen = {
    actions?: Act[] | null;
    aside?: string | null;
    at?: string | null;
    back?: string | null;
    badge?: number | null;
    bar?: boolean | null;
    blocks?: Block[] | null;
    call?: ScreenCall | null;
    chrome?: ScreenChrome | null;
    done?: Submit | null;
    figure?: Figure | null;
    focus?: boolean | null;
    follow?: boolean | null;
    footer?: ScreenFooter | null;
    header?: ScreenHeader | null;
    id?: string | null;
    large?: boolean | null;
    locale?: Locale | null;
    main_tab?: string | null;
    mark?: string | null;
    narrow?: boolean | null;
    pending?: Pending | null;
    personas?: Record<string, unknown>[] | null;
    pill?: ScreenPill | null;
    refresh?: boolean | null;
    search?: ScreenSearch | null;
    show?: Expr | null;
    side_stack?: boolean | null;
    sites?: number | null;
    source?: string | null;
    state?: Record<string, Lit> | null;
    status?: Label | null;
    stream?: string | null;
    threads?: Record<string, unknown>[] | null;
    title?: string | null;
    toggle?: ScreenToggle | null;
    trail?: string[] | null;
    url?: string | null;
    width?: ScreenWidth | null;
};
export type ScreenCall = {
    avatar?: string | null;
    end: Act;
    since: number;
    tap: Act;
    title: string;
};
export type ScreenChrome = {
    corner?: Act | null;
    search?: SearchField | null;
};
export type ScreenFooter = {
    actions?: Act[] | null;
    primary?: Act | null;
    subtitle?: string | null;
    title?: string | null;
};
export type ScreenHeader = {
    figures?: Figure[] | null;
    look?: HeaderLook | null;
};
export type ScreenPill = {
    avatars?: string[] | null;
    open?: boolean | null;
    title: string;
};
export type ScreenSearch = {
    action: string;
    placeholder?: string | null;
    results?: Block[] | null;
    value?: string | null;
};
export type ScreenToggle = {
    action: string;
    off: string;
    on: string;
    pressed?: boolean | null;
    tone?: Tone | null;
};
export type ScreenWidth = "narrow" | "medium" | "wide";
export type SearchField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    filters?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    placeholder?: string | null;
    prefix?: Affix | null;
    show?: Expr | null;
    suffix?: Affix | null;
    value?: string | null;
    was?: string | null;
};
export type Secret = {
    action: string;
    id?: string | null;
    label?: string | null;
    name: string;
    placeholder?: string | null;
    set?: boolean | null;
    settled?: Settled | null;
    show?: Expr | null;
    values?: Record<string, unknown> | null;
};
export type SecretField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    placeholder?: string | null;
    prefix?: Affix | null;
    reveal?: boolean | null;
    set?: boolean | null;
    show?: Expr | null;
    suffix?: Affix | null;
    value?: string | null;
    was?: string | null;
};
export type Section = {
    anchor?: SectionAnchor | null;
    backdrop?: BackdropLayer | null;
    bar?: Act[] | null;
    blocks: Block[];
    column?: SectionColumn | null;
    columns?: SectionColumns | null;
    drawer?: string | null;
    first?: boolean | null;
    fold?: SectionFold | null;
    foot?: SectionFoot | null;
    footer?: string | null;
    frame?: SectionFrame | null;
    header?: string | null;
    id?: string | null;
    look?: SectionLook | null;
    move?: Gesture | null;
    pane?: string | null;
    show?: Expr | null;
    side?: SectionSide | null;
    stretch?: Gesture | null;
    tab?: string | null;
};
export type SectionAnchor = "start" | "end";
export type SectionColumn = {
    fill?: number | null;
    max?: number | null;
    min?: number | null;
    width?: number | null;
};
export type SectionColumns = boolean | SectionPhone;
export type SectionEdge = "end" | "start";
export type SectionFold = {
    open: boolean;
};
export type SectionFoot = {
    profile: Act;
    quick: Act;
};
export type SectionFrame = "inset" | "window" | "phone";
export type SectionLook = "default" | "trace";
export type SectionPhone = "stack" | "tabs";
export type SectionSide = boolean | SectionEdge;
export type Seen = {
    at: string;
    detail: string;
    file?: string | null;
    line?: number | null;
    rule: string;
    run?: string | null;
    shot?: string | null;
};
export type Series = {
    as?: SeriesMark | null;
    dash?: boolean | null;
    fixed?: boolean | null;
    name: string;
    step?: number | null;
    tone?: Tone | null;
    values: number[];
};
export type SeriesColour = number | SeriesHue;
export type SeriesHue = "blue" | "teal" | "green" | "olive" | "amber" | "orange" | "red" | "rose" | "purple" | "indigo" | "brown" | "slate";
export type SeriesMark = "bar" | "line";
export type SetState = {
    key: string;
    to: Expr;
};
export type Settled = {
    reopen?: string | null;
    text: string;
    tone?: Tone | null;
};
export type Severity = "error" | "warn";
export type Shown = string | number | Bound | Time;
export type SignatureField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    file?: FileRef | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    typed?: boolean | null;
    was?: string | null;
};
export type Skeleton = {
    columns?: number | null;
    height?: SkeletonHeight | null;
    id?: string | null;
    label?: string | null;
    lines?: number | null;
    rows?: number | null;
    show?: Expr | null;
    variant?: SkeletonVariant | null;
    width?: SkeletonWidth | null;
};
export type SkeletonHeight = "xs" | "sm" | "md" | "lg" | "xl";
export type SkeletonVariant = "line" | "text" | "rect" | "circle" | "card" | "list" | "table";
export type SkeletonWidth = "xs" | "sm" | "md" | "lg" | "full";
export type Sky = "clear" | "windy" | "fog" | "storm";
export type SliderField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    max: number;
    min: number;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    step?: number | null;
    unit?: string | null;
    value?: number | null;
    was?: string | null;
};
export type SortDir = "asc" | "desc";
export type Span = {
    bold?: boolean | null;
    check?: boolean | null;
    cite?: number | null;
    code?: boolean | null;
    image?: string | null;
    italic?: boolean | null;
    kbd?: string[] | null;
    link?: string | null;
    strike?: boolean | null;
    text: string;
};
export type Stage = {
    id: string;
    label: string;
    sub?: string | null;
    tap?: Tap | null;
};
export type Stat = {
    figure?: Figure | null;
    id?: string | null;
    items?: Tile[] | null;
    label?: string | null;
    pick?: StatPick | null;
    show?: Expr | null;
    spark?: number[] | null;
    tone?: Tone | null;
    unit?: string | null;
    value?: Shown | null;
};
export type StatPick = {
    default?: string | null;
    name: string;
};
export type Step = {
    tap: StepOn;
} | {
    key: StepKey;
} | {
    type: StepType;
} | {
    paste: StepPaste;
} | {
    scroll: StepOn;
} | {
    frame: Frame;
} | {
    answer: Answer;
} | {
    shot: StepShot;
} | {
    gesture: StepGesture;
} | {
    refuse: StepRefuse;
} | {
    file: StepFile;
} | {
    slide: StepSlide;
} | {
    clock: StepClock;
};
export type StepClock = {
    ms: number;
};
export type StepFile = {
    field: string;
    handler: Handler;
    mime: string;
    name: string;
    size: number;
};
export type StepGesture = {
    grab: unknown;
    id: string;
    reach: unknown[];
    via: Via;
};
export type StepKey = {
    alt?: boolean | null;
    ctrl?: boolean | null;
    id?: string | null;
    key: string;
    shift?: boolean | null;
    via?: KeyFrom | null;
};
export type StepOn = {
    entry?: string | null;
    id: string;
    menu?: string | null;
};
export type StepPaste = {
    id: string;
    text: string;
};
export type StepRefuse = {
    toast: string;
};
export type StepShot = {
    name: string;
};
export type StepSlide = {
    field: string;
    to: number;
};
export type StepType = {
    id: string;
    text: string;
};
export type Steps = {
    bars?: Bar[] | null;
    blocks?: Block[] | null;
    captions?: StoryCaption[] | null;
    compact?: boolean | null;
    current?: string | null;
    done?: boolean | null;
    empty?: string | null;
    fallback?: Fallback | null;
    from?: string | null;
    id?: string | null;
    items?: StepsTick[] | null;
    repeat?: boolean | null;
    show?: Expr | null;
    steps?: Stage[] | null;
    stories?: Storyline[] | null;
    style?: StepsStyle | null;
    summary?: string | null;
    title?: string | null;
    to?: string | null;
    tone?: Tone | null;
};
export type StepsStyle = "stepper" | "dots" | "ticks" | "play";
export type StepsTick = {
    current?: boolean | null;
    label: string;
    meta?: string | null;
    tap?: Tap | null;
    tone?: Tone | null;
};
export type StoryCaption = {
    step: number;
    subtitle?: string | null;
    title: string;
};
export type StorySet = {
    mood: Mood;
    target: string;
};
export type StoryStep = {
    hide?: string[] | null;
    hold?: number | null;
    label: string;
    set?: StorySet[] | null;
    show?: string[] | null;
};
export type Storyline = {
    id: string;
    label: string;
    steps: StoryStep[];
};
export type Submit = {
    action: string;
    empty?: boolean | null;
    label: string;
    off?: boolean | null;
    values?: Record<string, unknown> | null;
};
export type Swatch = {
    colour: string;
    value?: string | null;
};
export type Sync = {
    close?: string[] | null;
    open: Have[];
};
export type Synced = {
    keys: KeyState[];
};
export type Table = {
    bands?: ColumnBand[] | null;
    calc?: Record<string, Expr> | null;
    columns: Column[];
    density?: TableDensity | null;
    edit?: Gesture | null;
    empty?: EmptyState | null;
    export?: ExportFormat[] | null;
    filter?: boolean | null;
    filters?: TableFilters | null;
    hide?: TablePart[] | null;
    id?: string | null;
    more?: Page | null;
    phone?: TablePhone | null;
    reorder?: Gesture | null;
    rows: TableRow[];
    select?: TableSelect | null;
    show?: Expr | null;
    sort?: TableSort | null;
    title?: string | null;
    virtualize?: boolean | null;
};
export type TableDensity = "default" | "compact" | "comfortable";
export type TableFilters = {
    action?: string | null;
    active?: FilterClause[] | null;
    fields?: FilterField[] | null;
    query?: string | null;
};
export type TablePart = "count" | "columns" | "density";
export type TablePhone = "cards" | "grid";
export type TableRow = {
    cells: Record<string, Cell>;
    detail?: RowDetail[] | null;
    estimated?: string[] | null;
    fixed?: boolean | null;
    fold?: SectionFold | null;
    group?: boolean | null;
    head?: GroupHead | null;
    id: string;
    tap?: Tap | null;
    tone?: Tone | null;
};
export type TableSelect = {
    actions: BulkAction[];
};
export type TableSort = {
    by: string;
    dir: SortDir;
};
export type Tap = {
    action?: string | null;
    copy?: string | null;
    focus?: string | null;
    keep?: boolean | null;
    open?: string | null;
    set?: SetState[] | null;
    sheet?: string | null;
    thread?: string | null;
    url?: string | null;
    values?: Record<string, unknown> | null;
};
export type Target = {
    max: number;
    min: number;
};
export type TermColour = number | number[];
export type TermCursor = {
    col: number;
    hidden?: boolean | null;
    row: number;
    shape?: CursorShape | null;
};
export type TermEvent = {
    on: "text";
    text: string;
} | ({
    on: "key";
} & TermKey) | {
    on: "paste";
    text: string;
} | {
    on: "resize";
    cols: number;
    rows: number;
} | {
    on: "focus";
} | {
    on: "blur";
};
export type TermKey = {
    alt?: boolean | null;
    ctrl?: boolean | null;
    key: string;
    shift?: boolean | null;
};
export type TermRow = {
    runs: TermRun[];
};
export type TermRun = {
    bg?: TermColour | null;
    bold?: boolean | null;
    cells?: number | null;
    fg?: TermColour | null;
    inverse?: boolean | null;
    italic?: boolean | null;
    link?: string | null;
    text: string;
    underline?: boolean | null;
};
export type TermSize = {
    cols: number;
    rows: number;
};
export type Terminal = {
    cols: number;
    cursor: TermCursor;
    earlier?: Page | null;
    history?: TermRow[] | null;
    id?: string | null;
    input?: string | null;
    rows: TermRow[];
    show?: Expr | null;
    title: string;
};
export type Text = {
    center?: boolean | null;
    font?: string | null;
    id?: string | null;
    markdown?: string | null;
    parts?: Part[] | null;
    rhythm?: ProseRhythm | null;
    show?: Expr | null;
    size?: number | null;
    sources?: string | null;
    streaming?: boolean | null;
    style?: TextStyle | null;
    text?: string | null;
    tone?: Tone | null;
    top?: number | null;
    until?: string | null;
    weight?: string | null;
};
export type TextField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    code?: number | null;
    currency?: string | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    keyboard?: Keyboard | null;
    label?: string | null;
    lines?: number | null;
    max?: number | null;
    name: string;
    open?: boolean | null;
    placeholder?: string | null;
    prefix?: Affix | null;
    preview?: TextPreview | null;
    rich?: boolean | null;
    show?: Expr | null;
    suffix?: Affix | null;
    under?: string | null;
    value?: FieldValue | null;
    was?: string | null;
};
export type TextPreview = "markdown";
export type TextStyle = "body" | "footnote";
export type TickField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    keyboard?: Keyboard | null;
    label?: string | null;
    name: string;
    on?: boolean | null;
    open?: boolean | null;
    placeholder?: string | null;
    show?: Expr | null;
    sub?: string | null;
    value?: FieldValue | null;
    was?: string | null;
};
export type Tile = {
    figure?: Figure | null;
    id?: string | null;
    label: string;
    spark?: number[] | null;
    tone?: Tone | null;
    unit?: string | null;
    value: Shown;
};
export type Time = {
    label?: string | null;
    since?: string | null;
    until?: string | null;
};
export type TimeAside = {
    label: string;
};
export type TimeBar = {
    end: string;
    fixed?: boolean | null;
    id: string;
    label?: string | null;
    progress?: number | null;
    series?: BarSeries | null;
    start: string;
    tap?: Tap | null;
    tone?: Tone | null;
};
export type TimeField = {
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    max?: string | null;
    min?: string | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    step?: number | null;
    value?: string | null;
    was?: string | null;
};
export type TimeRow = {
    actions?: Act[] | null;
    aside?: Label | null;
    bars: TimeBar[];
    children?: TimeRow[] | null;
    detail?: Block[] | null;
    draw?: Gesture | null;
    flags?: Label[] | null;
    fold?: SectionFold | null;
    id: string;
    move?: Gesture | null;
    stretch?: Gesture | null;
    subtitle?: string | null;
    tap?: Tap | null;
    title: string;
};
export type Timeline = {
    aside?: TimeAside | null;
    draw?: Gesture | null;
    empty?: string | null;
    fold?: TimelineFold | null;
    from: string;
    id?: string | null;
    move?: Gesture | null;
    off?: string[] | null;
    show?: Expr | null;
    stretch?: Gesture | null;
    title?: string | null;
    to: string;
    today?: string | null;
    tracks: TimeRow[];
};
export type TimelineFold = "one" | "many";
export type Timings = {
    first_paint_ms: number;
    frames_over_budget?: number | null;
    longest_frame_ms?: number | null;
    longest_patch_ms?: number | null;
    p99_patch_ms?: number | null;
    steps_ms: number[];
};
export type Toast = {
    fallback?: Fallback | null;
    haptic?: Haptic | null;
    id?: string | null;
    show?: Expr | null;
    title: string;
    tone?: Tone | null;
    undo?: Undo | null;
};
export type ToggleField = {
    as?: ToggleLook | null;
    badge?: Label | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    label?: string | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    value?: FieldValue | null;
    was?: string | null;
};
export type ToggleLook = "switch" | "check";
export type Tokens = {
    action: string;
    empty?: string | null;
    filter?: string | null;
    id?: string | null;
    label: string;
    placeholder?: string | null;
    query?: string | null;
    rows: Block[];
    show?: Expr | null;
    tokens: BarToken[];
};
export type Tone = "ok" | "warn" | "bad" | "info" | "mute" | "accent" | "working" | "needs" | "done" | "fail" | "idle";
export type Toned = string | Label;
export type Tool = {
    blocks?: Block[] | null;
    body?: string | null;
    duration_ms?: number | null;
    highlight?: number[] | null;
    id?: string | null;
    items?: TraceItem[] | null;
    kind?: ToolKind | null;
    name: string;
    settled?: Settled | null;
    show?: Expr | null;
    since?: string | null;
    state: ToolState;
    summary?: string | null;
    tap?: Tap | null;
};
export type ToolKind = "tool" | "thought" | "source" | "plan";
export type ToolState = "running" | "done" | "failed";
export type Toolbar = {
    center?: ToolbarItem[] | null;
    end?: ToolbarItem[] | null;
    id?: string | null;
    label: string;
    overflow?: Act[] | null;
    show?: Expr | null;
    start?: ToolbarItem[] | null;
    style?: ToolbarStyle | null;
};
export type ToolbarItem = {
    confirm?: Confirm | null;
    group?: ToolbarItem[] | null;
    icon?: string | null;
    id?: string | null;
    label: string;
    menu?: Act[] | null;
    pressed?: boolean | null;
    priority?: ToolbarPriority | null;
    style?: ButtonStyle | null;
    tap?: Tap | null;
    tone?: Tone | null;
    value?: Shown | null;
};
export type ToolbarPriority = "normal" | "low";
export type ToolbarStyle = "actions" | "status";
export type Total = "sum" | "avg" | "count";
export type Toward = "front" | "left" | "right" | "up" | "down" | "up-left" | "up-right" | "down-left" | "down-right";
export type Trace = {
    name: string;
    tone?: Tone | null;
    x: number[];
    y: number[];
};
export type TraceItem = {
    label: string;
    state: TraceItemState;
};
export type TraceItemState = "todo" | "running" | "done" | "failed";
export type Tree = {
    density?: Density | null;
    empty?: string | null;
    id?: string | null;
    nodes: TreeItem[];
    search?: TreeSearch | null;
    show?: Expr | null;
    title?: string | null;
    toggle?: string | null;
};
export type TreeDrawn = "native" | "fallback" | "hidden";
export type TreeItem = {
    actions?: Act[] | null;
    badge?: Label | null;
    children?: TreeItem[] | null;
    expanded?: boolean | null;
    icon?: string | null;
    id: string;
    label: string;
    more?: More | null;
    selected?: boolean | null;
    subtitle?: Toned | null;
    tap?: Tap | null;
    tone?: Tone | null;
};
export type TreeNode = {
    children: TreeNode[];
    drawn: TreeDrawn;
    fields?: FieldNode[] | null;
    id?: string | null;
    kind: string;
    name: string;
    rect?: number[] | null;
    role: string;
    text?: string | null;
    variant?: string | null;
};
export type TreeSearch = {
    action?: string | null;
    placeholder?: string | null;
    value?: string | null;
};
export type Undo = {
    action: string;
    confirm?: Confirm | null;
    label?: string | null;
    values?: Record<string, unknown> | null;
};
export type UploadField = {
    accept?: Accept[] | null;
    badge?: Label | null;
    capture?: boolean | null;
    changed?: boolean | null;
    checks?: Check[] | null;
    default?: FieldDefault | null;
    divider?: boolean | null;
    doc?: string | null;
    enabled?: Expr | null;
    error?: string | null;
    files?: FileRef[] | null;
    ghost?: Ghost | null;
    label?: string | null;
    many?: boolean | null;
    mb?: number | null;
    name: string;
    open?: boolean | null;
    show?: Expr | null;
    style?: UploadStyle | null;
    was?: string | null;
};
export type UploadStyle = "files" | "photo";
export type Via = "pointer" | "keys" | "action";
export type Weather = {
    fog?: number | null;
    line?: string | null;
    sky: Sky;
    storm?: boolean | null;
    wind?: number | null;
};
export type Web = {
    height: number;
    id?: string | null;
    show?: Expr | null;
    src: string;
};
export type Why = "evicted" | "unpaired" | "handover";
export type Working = {
    since: string;
};
export type Kind = "screen" | "modal" | "sheet" | "section" | "list" | "row" | "card" | "choice" | "form" | "config" | "secret" | "run" | "button" | "chips" | "stat" | "text" | "images" | "web" | "diff" | "editor" | "scene" | "diagram" | "composer" | "lines" | "prose" | "hero" | "media" | "nav" | "sidebar" | "island" | "table" | "steps" | "chart" | "toast" | "pages" | "timeline" | "import" | "message" | "tool" | "boxplot" | "heat" | "plot" | "glance" | "gauge" | "terminal" | "face" | "keyrow" | "tokens" | "alert" | "filter" | "skeleton" | "pagination" | "tree" | "command" | "carousel" | "toolbar" | "hover_card";
