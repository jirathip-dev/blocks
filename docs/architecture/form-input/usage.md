# Usage: how the callers read

Sketches, not built code. `crates/blocks/tests/model/input.rs` runs the built reading.

## 1. The app turns the feature on

```toml
blocks = { version = "3", features = ["input"] }
```

An app never names `blocks-macros`. A build without the feature is today's build.

## 2. One struct is the form and its input

```rust
use blocks::{Form, FromValues, Submit};

#[derive(FromValues)]
struct SignUp {
    #[input(label = "Email", placeholder = "you@example.org")]
    email: String,
    #[input(slider(1, 50), label = "Seats")]
    seats: u32,
    #[input(label = "Send me updates")]
    updates: bool,
    #[input(picker, label = "Plan", options = ["free", "team"])]
    plan: String,
    note: Option<String>,
}
```

`email` and `note` draw as text, `updates` as a toggle: the Rust type picks the field. `seats` and `plan` name
theirs. Every `key = value` is the field type's own builder setter, so `label = "Email"` is `.label("Email")`.

## 3. The screen

```rust
fn form(fields: Vec<Field>) -> Form {
    Form::new(fields).id("signup").submit(Submit { label: "Create".into(), action: "sign-up".into(), ..Submit::default() })
}

let screen = Screen::new().blocks(vec![Block::Form(Box::new(form(SignUp::fields())))]);
```

## 4. The handler

```rust
fn sign_up(action: &Action, old: &Block) -> Answer {
    let input = match SignUp::from_values(&action.values) {
        Ok(input) => input,
        Err(no) => return drawn_again(old, &no),
    };
    if taken(&input.email) {
        let no = Invalid::of(&action.values).say("email", "That email is taken");
        return drawn_again(old, &no);
    }
    create(input)
}

fn drawn_again(old: &Block, no: &Invalid) -> Answer {
    let new = screen_with(form(no.onto(SignUp::fields(), "th")));
    Answer { ops: blocks::diff(old, &new), ..Answer::default() }
}
```

- `from_values` reads every field and names every one that does not fit, not only the first.
- `onto` gives the same fields back, each with its finding as its `error` and holding what was typed, so a redraw
  does not empty the form. `"th"` draws the built-in findings in Thai; any other language draws English.
- The app's own finding (a taken email) goes through the same `Invalid`, so it draws the same way.
- A handler that reads one finding: `no.iter()` gives `(name, &Misfit)` pairs in the struct's order.

## 5. A live form: one field per action

A `config`, or a `form` with an `action` and no `submit`, sends only the field that changed.

```rust
#[derive(FromValues)]
struct Settings {
    #[input(slider(80, 130), label = "Text size", unit = "%")]
    size: Sometimes<u32>,
    #[input(label = "Display name")]
    name: Sometimes<Option<String>>,
}

let edit = Settings::from_values(&action.values)?;
if let Sometimes::Sent(size) = edit.size { set_size(size) }
if let Sometimes::Sent(name) = edit.name { set_name(name) }
```

`Unsent` is "this action was not about that field". `Sent(None)` is "the user emptied it".

## 6. A form a model wrote

```rust
let Some(values) = model::own(&turn.id, &action) else { return not_ours() };
let answer = Feedback::from_values(&values);
```

`from_values` takes the values, not the action, so what `model::own` returns reads the same way.

## 7. A static page's post

```rust
let action = Action::from_form(&body)?;
let input = SignUp::from_values(&action.values);
```

A post is all strings and leaves an unticked box out. The same struct reads it: `"8"` is 8, `"on"` is true, a
toggle that is not there is false.

## 8. A field type that cannot hold the Rust type

```rust
#[input(toggle)]
seats: u32,
```

```
error[E0277]: a `ToggleField` does not send a `u32`
    = help: the trait `FromField<ToggleField>` is not implemented for `u32`
help: `u32` implements trait `FromField<K>`
    | impl FromField<TextField> for u32 {
    | impl FromField<SliderField> for u32 {
```

It does not build. The lines are rustc 1.99.1's on the prototype, shortened: it names the field types a `u32` does
read from.

## 9. An app's own type

```rust
enum Plan { Free, Team }

impl FromField<PickerField> for Plan {
    fn read(sent: &Value) -> Result<Self, Misfit> {
        match sent.as_str() {
            Some("free") => Ok(Self::Free),
            Some("team") => Ok(Self::Team),
            _ => Err(Misfit::Choice),
        }
    }
}

#[input(picker, options = ["free", "team"])]
plan: Plan,
```

## 10. What stays the host's

- The request type. Laravel's `Valid<T>` wraps a request; blocks has none. A host with an HTTP framework writes its
  own extractor around `T::from_values(&action.values)`.
- Rules beyond the type: a length, an address that looks like an email, two fields that must agree. The handler
  checks them and reports through `Invalid::say`.
- A value the submit carries itself (`Submit.values`, an item's id): read with `Action::read`, as today.
