# extensions: the shapes (#794)

One value per renderer, called `Extensions` everywhere. It has three slots at most. Local behaviour has none: it is
data in the screen.

| Slot | Keyed by | A repeat | Rust core | Desktop | Web shell | React | SwiftUI |
|---|---|---|---|---|---|---|---|
| kinds | the block's `type` | refused | a name | a draw function | a `Renderer` | a component | a `Draw` |
| islands | the island's `name` | refused | none | a maker | an element class | a component | an `IslandDraw` |
| styles | a kind or a finish the bundle does not own | the later one wins | none | a wrap per kind | stylesheets, in order | none (the page's CSS) | a `BlockStyle` per kind, a `FinishStyle` per finish |

A kind and an island are names the bundle owns, so two views for one name is a mistake and is refused. A style
decorates a name that is core's or another bundle's, so order decides, as it does for CSS; the app merges its own
bundle last.

## Rust core: `crates/blocks/src/extensions.rs` (new)

```rust
/// What an app and its packages add to blocks, by name: what a server and its tests check a screen against.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Extensions { kinds: BTreeSet<String> }

/// A name a bundle refused.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Refused {
    Core { kind: String },      // a core kind has the name
    Twice { name: String },     // the bundle has the kind or the island already
}

impl Extensions {
    pub fn new() -> Self;
    pub fn kind(self, name: &str) -> Result<Self, Refused>;
    pub fn and(self, other: Self) -> Result<Self, Refused>;
    pub fn kinds(&self) -> Vec<&str>;                         // sorted: the `app` argument of `check`, `lint` and `gate`
}
```

No serde derive, no dependency, no feature: the default build has it and an app that does not call it links none of
it. `Built::check`, `guard::lint`, `lint_for`, `hatches`, `example`, `explore::walk`, `explore::replay` and
`testing::gate` keep their `app: &[&str]`; about 100 callers pass `&[]` and do not change.

## Desktop: `crates/blocks-desktop/src/island.rs` (today's private `Apps`, line 57, made public under the shared name)

```rust
/// An app's or a package's views for the desktop renderer: its kinds, its islands and its wraps.
#[derive(Clone, Default)]
pub struct Extensions {
    names: blocks::Extensions,
    kinds: BTreeMap<String, View>,
    islands: BTreeMap<String, Make>,
    wraps: BTreeMap<String, Wrap>,
}

impl Extensions {
    pub fn new() -> Self;
    pub fn kind(self, name: &str, draw: impl Fn(&mut Ui, &AppBlock, &mut Out<'_>) + 'static) -> Result<Self, Refused>;
    pub fn island<I: Island + 'static>(self, name: &str, make: impl Fn() -> Box<I> + 'static) -> Result<Self, Refused>;
    pub fn wrap(self, kind: &str, wrap: impl Fn(&mut Ui, &Styled<'_>, &mut dyn FnMut(&mut Ui)) + 'static) -> Self;
    pub fn and(self, other: Self) -> Result<Self, Refused>;
    pub fn names(&self) -> &blocks::Extensions;
}

impl Kit {
    pub fn extensions(self, ext: Extensions) -> Self;          // replaces the kit's bundle
    pub fn names(&self) -> &blocks::Extensions;
}
```

`Kit` keeps `look`, `art` and `pictures`: one per app, not a package's to give.

## Web: `web/src/core/extend.ts` (new), typed by each renderer

```ts
// core/extend.ts: no DOM, shared by the shell and React
export class Twice extends Error { readonly slot: "kinds" | "islands"; readonly name: string }
export function extend<E extends Slots>(...parts: readonly E[]): E;   // kinds and islands: a repeat throws; css: joined in order

// shell/extensions.ts
export type Extensions = {
  readonly kinds?: AppBlocks;                                    // today's type: name to Renderer, core names `never`
  readonly islands?: Readonly<Record<string, CustomElementConstructor>>;
  readonly css?: readonly string[];
};
export type Mount = { /* as today */ extensions?: Extensions };

// react/src/view.ts
export type Extensions = { readonly kinds?: AppKinds; readonly islands?: Islands };
export type BlocksViewProps = Props & { /* as today */ extensions?: Extensions };
```

`mount` and `adopt` are the only code that reads a shell bundle: they link `css`, define each island whose tag
`customElements.get` does not know, and hand `kinds` to `host` as `Own.apps`. A name already defined keeps its first
class, as the platform has it, so mounting twice does what mounting once did.

## SwiftUI: `swift/Sources/BlocksUI/Extensions.swift` (new)

```swift
/// What an app or a package adds to blocks: its kinds, its islands and its styles.
public struct Extensions: Sendable {
    public init()
    public func kind(_ name: String, _ draw: @escaping AppBlocks.Draw) throws(ExtensionsError) -> Extensions
    public func island(_ name: String, _ draw: @escaping IslandDraw) throws(ExtensionsError) -> Extensions
    public func blockStyle(_ type: String, _ style: some BlockStyle) -> Extensions
    public func finishStyle<S: FinishStyle>(_ finish: Finish, _ style: S) -> Extensions
    public func merging(_ other: Extensions) throws(ExtensionsError) -> Extensions
    public var kinds: [String] { get }                           // sorted, for a test
}

public enum ExtensionsError: Error, Equatable, Sendable {
    case clash(String)      // a core kind has the name
    case twice(String)      // the bundle has the kind or the island already
}

extension View {
    public func extensions(_ extensions: Extensions) -> some View
}
```

One environment entry, `\.extensions`, takes the place of four (`appBlocks`' views, `islands`, `blockStyles`,
`finishStyles`). A modifier cannot throw, so two `.extensions` on one tree merge with the one nearer the view winning,
as `.islands` and `.blockStyle` do today; `merging` is where a repeat is refused. `AppBlocks` keeps `figure`, `poster`
and `unknown`: the app's art and its policy, one per app.

## Not in the bundle

| Thing | Why | Where it stays |
|---|---|---|
| local behaviour | declared in the screen and evaluated the same way by every renderer; a registered behaviour would be code in a screen | `Screen::state`, `show`, `checks`, `Tap::set` |
| tokens: `Scheme`, `Style`, a theme pack | one per app, picked by its owner; two packages cannot both set the radius | `Kit::new(look)`, `mount`'s `theme`/`schemes`/`look`, `.blocksLook`, `site::Look` |
| art: figures, posters, words, pictures | one per app | `Kit::art`, `Kit::pictures`, `Theme`, `AppBlocks(figure:poster:)` |
| the shell's parts: `components`, `file`, `store`, `edit` | the page's, not a kind's | `Mount` |
| `.blocks/guard.json`'s `kinds`, `css`, `scripts` | the CLI reads a file, not code | `guard::Config`; an app's test may hold `config.kinds == ext.kinds()` |
