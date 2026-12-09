# Typed form input

One struct is both a form's fields and what its handler reads, so the two cannot drift. The decision and its
reasons: `docs/architecture/form-input/`.

## Turn it on

```toml
blocks = { version = "3", features = ["input"] }
```

Without the feature the crate builds as it did; an app never names `blocks-macros`.

## One struct

```rust
use blocks::{Form, FromValues};

#[derive(Debug, FromValues)]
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

let form = Form::new(SignUp::fields());
assert_eq!(form.fields.len(), 5);

let sent = serde_json::json!({"email": "a@b.c", "seats": 8, "updates": true, "plan": "team"});
let input = SignUp::from_values(sent.as_object().unwrap()).unwrap();
assert_eq!((input.seats, input.note), (8, None));

let sent = serde_json::json!({"email": "", "seats": "7.5", "plan": "gold"});
let no = SignUp::from_values(sent.as_object().unwrap()).unwrap_err();
assert_eq!(no.to_string(), "email: required; seats: not a whole number; plan: not one of the options");
let drawn = no.onto(SignUp::fields(), "th");
assert_eq!(drawn.len(), 5);
```

- `#[input(..)]` holds the field type's word (`text`, `toggle`, `picker`, `secret`, `search`, `slider`, `tick`,
  `upload`, `scan`) with its required values in brackets, `name = "wire-name"`, and any builder setter of that type
  as `setter = value`; `["a", "b"]` is written as a list of strings.
- With no word, the Rust type picks the field through `Option` and `Sometimes`: `String` is text, `bool` a toggle,
  a number text with the number keyboard.
- `from_values` takes `Action.values` or what `model::own` returns, and names every field that does not fit.
- `Invalid::onto` gives the fields back, each with its finding as `error` and holding what was typed (a secret
  keeps nothing); `"th"` draws the built-in findings in Thai, any other language English. `Invalid::say` adds an
  app's own finding.

## Left out, null and blank

No renderer's form sends null, and an empty field is blank or left out depending on the renderer, so all three are
one "nothing": a `String` or number is then required, a `bool` false, an `Option` `None`. A live form sends one field
per action; `Sometimes<T>` tells "this action was not about the field" (`Unsent`) from the rest.

```rust
use blocks::{FromValues, Sometimes};

#[derive(Debug, PartialEq, FromValues)]
struct Settings {
    #[input(slider(80, 130), unit = "%")]
    size: Sometimes<u32>,
    name: Sometimes<Option<String>>,
}

let sent = serde_json::json!({"name": ""});
let edit = Settings::from_values(sent.as_object().unwrap()).unwrap();
assert_eq!(edit, Settings { size: Sometimes::Unsent, name: Sometimes::Sent(None) });
```

## A field type that cannot hold the Rust type

It does not build: `a `ToggleField` does not send a `u32``.

```rust,compile_fail,E0277
use blocks::FromValues;

#[derive(FromValues)]
struct Wrong {
    #[input(toggle)]
    seats: u32,
}
```

## An app's own type

```rust
use blocks::{FromField, FromValues, Misfit, PickerField};
use serde_json::Value;

#[derive(Debug, PartialEq)]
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

#[derive(FromValues)]
struct Pick {
    #[input(picker, options = ["free", "team"])]
    plan: Plan,
}

let sent = serde_json::json!({"plan": "team"});
assert_eq!(Pick::from_values(sent.as_object().unwrap()).unwrap().plan, Plan::Team);
```
