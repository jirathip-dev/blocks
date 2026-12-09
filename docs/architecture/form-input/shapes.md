# Shapes

Everything here is behind the `input` feature. Names are final; bodies are the impl lane's.

## The traits and types

```rust
/// A form's typed input: its fields, and itself read from the values those fields send.
pub trait FromValues: Sized {
    fn fields() -> Vec<Field>;
    fn from_values(values: &Fields) -> Result<Self, Invalid>;
}

/// A field type as an input reads it.
pub trait Sends: Into<Field> {
    /// Whether `sent` is the field holding nothing: null, a blank string, an empty list; a tick's `false`.
    fn nothing(sent: &Value) -> bool { .. }
    /// What the field itself refuses: a slider's number off its track, a picker's text that is no option.
    fn refuses(&self, sent: &Value) -> Option<Misfit> { None }
    /// The field holding `sent` as its start value; a secret, an upload and a scan keep nothing.
    fn keep(&mut self, sent: &Value) {}
}

/// A Rust type read from what a `K` field sends.
#[diagnostic::on_unimplemented(message = "a `{K}` does not send a `{Self}`")]
pub trait FromField<K: Sends>: Sized {
    fn read(sent: &Value) -> Result<Self, Misfit>;
    /// The value when the field held nothing; `None` makes the field required.
    fn absent() -> Option<Self> { None }
    /// The value when the action did not name the field; the same as `absent` unless overridden.
    fn missing() -> Option<Self> { Self::absent() }
}

/// A live form's field: the action was about it, or was not.
pub enum Sometimes<T> { Unsent, Sent(T) }

/// Why one value did not fit.
pub enum Misfit { Required, Number, Whole, Range, Choice, Shape, Other(String) }

/// The findings of one read, by field name in the struct's order, with the values that were sent.
pub struct Invalid { .. }

impl Invalid {
    pub fn of(values: &Fields) -> Self;
    pub fn say(self, name: &str, text: &str) -> Self;
    pub fn iter(&self) -> impl Iterator<Item = (&str, &Misfit)>;
    pub fn onto(&self, fields: Vec<Field>, lang: &str) -> Vec<Field>;
}

/// The reader a `from_values` drives, one `take` per field.
pub struct Read<'a> { .. }

impl<'a> Read<'a> {
    pub fn new(values: &'a Fields) -> Self;
    pub fn take<T: FromField<K>, K: Sends>(&mut self, name: &str, field: &K) -> Option<T>;
    pub fn invalid(self) -> Invalid;
}
```

`Invalid` is `Debug`, `Display` and `std::error::Error`. `Misfit::Other` holds an app's own text.

## How one field is read

`take` looks the name up in the values and asks three things in order.

| The values hold | A plain `T` (`String`, a number) | `bool`, `Vec<String>` | `Option<T>` | `Sometimes<T>` |
|---|---|---|---|---|
| no such name | `Required` | `false`, an empty list | `None` | `Unsent` |
| nothing: null, a blank string, an empty list, a tick's `false` | `Required` | `false`, an empty list | `None` | `Sent` of `T`'s row |
| a value the field refuses | the field's `Misfit` | | the same | the same |
| any other value | `T::read` | `T::read` | `Some` of it | `Sent` of it |

Left out, null and blank are one case for a submitted form. Only `Sometimes` tells left out from blank.

## What each field type sends and which Rust types read it

| Field | Sends | Reads as | The field refuses | `keep` |
|---|---|---|---|---|
| `text` | a string; a number or bool when its `value` was one | `String`, every integer and float | | yes |
| `search` | a string | `String` | | yes |
| `secret` | a string | `String` | | never |
| `toggle` | a bool; `"on"` from a post | `bool` | | yes |
| `picker` | a string | `String`, an app's own type | text that is none of its `options`, when it has any | yes |
| `slider` | a number; digits from a post | every integer and float | a number under `min` or over `max` | yes |
| `tick` | the amount as a string, or `false` | `String`, every integer and float; `false` is nothing | | yes |
| `upload`, `scan` | a list of ids | `Vec<String>` | | never |

The readers are lenient where renderers differ and strict where they agree:

- `String` takes a string as typed (not trimmed), and a number or bool as its text.
- A number takes a JSON number or a string of digits, trimmed. An integer refuses a fraction (`Whole`) and a number
  outside its own range (`Range`).
- `bool` takes `true`, `false`, `"on"`, `"true"` and `"false"`.
- Anything else (an object where text belongs) is `Shape`: no renderer sends it.

Each field type's `impl Sends` and its `impl FromField<Self> for ..` lines sit in its own file,
`crates/blocks/src/kind/field/<type>.rs`. The shared readers (`text`, `number`, `flag`, `ids`) and the `Option` and
`Sometimes` impls are in `crates/blocks/src/kind/sent.rs`.

## The built-in words

| `Misfit` | English | Thai |
|---|---|---|
| `Required` | required | ต้องกรอก |
| `Number` | not a number | ต้องเป็นตัวเลข |
| `Whole` | not a whole number | ต้องเป็นจำนวนเต็ม |
| `Range` | out of range | อยู่นอกช่วง |
| `Choice` | not one of the options | ไม่อยู่ในตัวเลือก |
| `Shape` | not what this field sends | ค่าไม่ตรงกับช่อง |

`onto` writes Thai for `"th"`, else English, the rule a field's own words follow. An app that wants other words
maps `iter()` itself.

## The derive's attributes

`#[derive(FromValues)]` takes a struct with named fields and no generics. Each field may carry one `#[input(..)]`:

```
#[input( [type [(args)]] [, name = "wire-name"] [, setter = value]* )]
```

| Part | Meaning | Written as |
|---|---|---|
| `type` | the field type, a lower-case word: `text`, `toggle`, `picker`, `secret`, `search`, `slider`, `tick`, `upload`, `scan` | `<Type>Field` from the word: `slider` is `blocks::SliderField` |
| `(args)` | the type's required values after its name | `slider(1, 50)` is `SliderField::new(name, 1, 50)` |
| `name` | the name on the wire | default: the Rust field's name as written |
| `setter = value` | any builder setter of that field type | `.setter(value)`; a `["a", "b"]` list is written as a `Vec` |

With no `type`, the Rust type picks it, read through `Option<..>` and `Sometimes<..>`:

| Rust type as written | Field |
|---|---|
| `String` | `text` |
| `bool` | `toggle` |
| `u8` to `u64`, `i8` to `i64`, `usize`, `isize`, `f32`, `f64` | `text` with `keyboard = Keyboard::Number` |
| anything else | the macro's own error at that field: name its type |

The macro holds no list of field types and no list of setters. A wrong word is rustc's "cannot find type"; a wrong
setter is rustc's "no method named"; a field type that cannot hold the Rust type is the `FromField` error
(`usage.md` part 8). Each is reported at the attribute, not inside generated code.

## What the derive writes

For `SignUp` in `usage.md`, in substance (`crates/blocks-macros` writes it whole):

```rust
impl ::blocks::FromValues for SignUp {
    fn fields() -> Vec<::blocks::Field> {
        vec![email().into(), seats().into(), updates().into(), plan().into(), note().into()]
    }

    fn from_values(values: &::blocks::Fields) -> Result<Self, ::blocks::Invalid> {
        let mut r = ::blocks::input::Read::new(values);
        let got = (
            r.take::<String, _>("email", &email()),
            r.take::<u32, _>("seats", &seats()),
            r.take::<bool, _>("updates", &updates()),
            r.take::<String, _>("plan", &plan()),
            r.take::<Option<String>, _>("note", &note()),
        );
        match got {
            (Some(email), Some(seats), Some(updates), Some(plan), Some(note)) => Ok(Self { email, seats, updates, plan, note }),
            _ => Err(r.invalid()),
        }
    }
}
```

`email()` stands for `::blocks::TextField::new("email").label("Email").placeholder("you@example.org")`: each field
is built once in the struct and used by both methods, which is why the two cannot drift.

## The manifests

```toml
# Cargo.toml, [workspace.dependencies]
blocks-macros = { path = "crates/blocks-macros", version = "=3.1.0" }
proc-macro2 = "1"
quote = "1"
syn = { version = "3", default-features = false, features = ["clone-impls", "derive", "parsing", "printing", "proc-macro"] }

# crates/blocks/Cargo.toml
[features]
input = ["dep:blocks-macros"]
[dependencies]
blocks-macros = { workspace = true, optional = true }

# crates/blocks-macros/Cargo.toml
[package]
name = "blocks-macros"
publish = true
[lib]
proc-macro = true
[dependencies]
proc-macro2.workspace = true
quote.workspace = true
syn.workspace = true
```

`syn`'s features are the ones `serde_derive` already turns on, so nothing more of it is compiled. The version pin
sits in the root manifest, which a release bump already edits.
