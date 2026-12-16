macro_rules! wire {
    ($(#[$m:meta])* pub struct $name:ident { $($body:tt)* }) => {
        wire!(@field [$(#[$m])* pub struct $name] [] $($body)*);
    };
    (@field [$($head:tt)*] [$($out:tt)*] $(#[$fm:meta])* $f:ident: Option<$t:ty>, $($rest:tt)*) => {
        wire!(@field [$($head)*] [$($out)* $(#[$fm])*
            #[serde(default, skip_serializing_if = "Option::is_none")] pub $f: Option<$t>,] $($rest)*);
    };
    (@field [$($head:tt)*] [$($out:tt)*] $(#[$fm:meta])* $f:ident: $t:ty, $($rest:tt)*) => {
        wire!(@field [$($head)*] [$($out)* $(#[$fm])* pub $f: $t,] $($rest)*);
    };
    (@field [$($head:tt)*] [$($out:tt)*]) => {
        #[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        $($head)* { $($out)* }
    };
}

macro_rules! words {
    ($(#[$m:meta])* $name:ident { $(#[$fm:meta])* $first:ident $(, $(#[$vm:meta])* $v:ident)* $(,)? }) => {
        $(#[$m])*
        #[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        #[serde(rename_all = "kebab-case")]
        pub enum $name {
            #[default]
            $(#[$fm])*
            $first,
            $($(#[$vm])* $v,)*
            #[serde(untagged)]
            Other(String),
        }
    };
}

macro_rules! kind {
    ($(#[$m:meta])* pub struct $name:ident { id: Option<String>, $($body:tt)* }) => {
        kind!(@field [$(#[$m])* $name] [] [] [] id: Option<String>, $($body)*);

        impl $crate::kind::Held for $name {
            fn id(&self) -> Option<&str> {
                self.id.as_deref()
            }

            fn more(&self) -> &$crate::kind::Fields {
                &self.more
            }
        }
    };
    ($(#[$m:meta])* pub struct $name:ident { $($body:tt)* }) => {
        kind!(@field [$(#[$m])* $name] [] [] [] $($body)*);
    };
    (@field $head:tt [$($out:tt)*] [$($req:tt)*] [$($opt:tt)*]
        $(#[$fm:meta])* $f:ident: Option<$t:ty>, $($rest:tt)*) => {
        kind!(@field $head [$($out)* $(#[$fm])*
            #[serde(default, skip_serializing_if = "Option::is_none")] pub $f: Option<$t>,]
            [$($req)*] [$($opt)* ($f $t)] $($rest)*);
    };
    (@field $head:tt [$($out:tt)*] [$($req:tt)*] [$($opt:tt)*] $(#[$fm:meta])* $f:ident: $t:ty, $($rest:tt)*) => {
        kind!(@field $head [$($out)* $(#[$fm])* pub $f: $t,] [$($req)* ($f $t)] [$($opt)*] $($rest)*);
    };
    (@field [$(#[$m:meta])* $name:ident] [$($out:tt)*] [$(($rf:ident $rt:ty))*] [$(($of:ident $ot:ty))*]) => {
        #[derive(Clone, Debug, Default, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        $(#[$m])*
        pub struct $name {
            $($out)*
            #[serde(default, skip_serializing_if = "Option::is_none")]
            pub show: Option<$crate::expr::Expr>,
            #[serde(flatten)]
            pub more: $crate::kind::Fields,
        }

        impl $name {
            /// The kind with its required fields; a setter adds each optional one.
            #[must_use]
            pub fn new($($rf: impl Into<$rt>),*) -> Self {
                Self { $($rf: $rf.into(),)* ..<Self as Default>::default() }
            }

            $(
                #[must_use]
                pub fn $of(mut self, v: impl Into<$ot>) -> Self {
                    self.$of = Some(v.into());
                    self
                }
            )*

            #[must_use]
            pub fn show(mut self, e: $crate::expr::Expr) -> Self {
                self.show = Some(e);
                self
            }
        }

        impl $crate::kind::BuilderSpec for $name {
            const PARAMS: &'static [(&'static str, &'static str)] = &[
                $((stringify!($rf), stringify!($rt)),)*
            ];
            const SETTERS: &'static [(&'static str, &'static str)] = &[
                $((stringify!($of), stringify!($ot)),)*
                ("show", "Expr"),
            ];
            const CTORS: &'static [$crate::kind::BuilderCtor] = &[$crate::kind::BuilderCtor {
                variant: None,
                rust_type: stringify!($name),
                params: Self::PARAMS,
                setters: Self::SETTERS,
            }];
        }
    };
}

macro_rules! field {
    ($(#[$m:meta])* pub struct $name:ident { $($body:tt)* }) => {
        kind! {
            $(#[$m])*
            pub struct $name {
                name: String,
                label: Option<String>,
                badge: Option<$crate::kind::Label>,
                $($body)*
                doc: Option<String>,
                was: Option<String>,
                changed: Option<bool>,
                default: Option<$crate::kind::FieldDefault>,
                error: Option<String>,
                open: Option<bool>,
                enabled: Option<Expr>,
                checks: Option<Vec<Check>>,
                divider: Option<bool>,
            }
        }
    };
}

macro_rules! fields {
    ($($v:ident($t:ty) = $name:literal,)*) => {
        /// A form's field: an object whose `type` names its type (each may carry an optional `badge` drawn beside its label); any other `type` is kept whole and drawn as text.
        #[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        #[serde(tag = "type")]
        pub enum Field {
            $(#[serde(rename = $name)] $v($t),)*
            #[serde(untagged)]
            Other(OtherField),
        }

        impl Field {
            /// The known types' names.
            pub const TYPES: &[&str] = &[$($name),*];

            /// Each known field type's compiled Rust builder metadata, in `TYPES`' order.
            pub const BUILDERS: &[$crate::kind::BuilderInfo] = &[$(
                $crate::kind::BuilderInfo {
                    kind: $name,
                    variant: stringify!($v),
                    rust_type: stringify!($t),
                    ctors: <$t as $crate::kind::BuilderSpec>::CTORS,
                },
            )*];

            /// Every word a field draws itself: the row's, then each type's.
            pub const WORDS: &[&[Word]] = &[ROW_WORDS, super::locale::KIND_WORDS, $(<$t>::WORDS),*];

            /// Each known type's role in the drawn tree, in `TYPES`' order.
            pub const ROLES: &[&str] = &[$(<$t>::ROLE),*];

            #[cfg(feature = "schema")]
            #[doc(hidden)]
            pub fn samples() -> Vec<Self> {
                vec![$(Self::$v(<$t>::sample())),*]
            }

            /// The field's name: its key in local state and in the values sent.
            pub fn name(&self) -> &str {
                match self {
                    $(Self::$v(f) => &f.name,)*
                    Self::Other(f) => &f.name,
                }
            }

            /// The field's label, else its name.
            pub fn label(&self) -> &str {
                let label = match self {
                    $(Self::$v(f) => f.label.as_deref(),)*
                    Self::Other(f) => f.label.as_deref(),
                };
                label.unwrap_or(self.name())
            }

            #[cfg(feature = "input")]
            pub(crate) fn keep(&mut self, sent: &serde_json::Value) {
                match self {
                    $(Self::$v(f) => $crate::kind::Sends::keep(f, sent),)*
                    Self::Other(_) => {}
                }
            }

            #[cfg(feature = "input")]
            pub(crate) fn error(&mut self, error: Option<String>) {
                match self {
                    $(Self::$v(f) => f.error = error,)*
                    Self::Other(f) => f.error = error,
                }
            }

            /// Whether `enabled` is a bare false: the field is never typed into.
            pub fn locked(&self) -> bool {
                let enabled = match self {
                    $(Self::$v(f) => f.enabled.as_ref(),)*
                    Self::Other(f) => f.enabled.as_ref(),
                };
                enabled == Some(&Expr::Lit(crate::expr::Lit::Bool(false)))
            }
        }

        $(impl From<$t> for Field {
            fn from(f: $t) -> Self {
                Self::$v(f)
            }
        })*
    };
}

macro_rules! kinds {
    ($($m:ident { $($(#[$a:meta])* $v:ident($t:ty) = $name:literal),+ })*) => {
        $(mod $m; #[allow(unused_imports, reason = "an old name's file holds no type of its own")] pub use $m::*;)*

        pub(super) fn samples() -> Vec<Block> {
            [$($m::sample()),*].concat()
        }

        kinds!(@list $($($(#[$a])* $v($t) = $name,)+)*);
    };
    (@list $($(#[$a:meta])* $v:ident($t:ty) = $name:literal,)*) => {
        /// A block: an object whose `type` names its kind; any other `type` is an app's own.
        #[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
        #[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
        #[serde(tag = "type")]
        pub enum Block {
            $($(#[$a])* #[serde(rename = $name)] $v(Box<$t>),)*
            #[serde(untagged)]
            App(Box<AppBlock>),
        }

        impl Block {
            /// The core kinds' `type` names.
            pub const KINDS: &[&str] = &[$($name),*];

            /// Each core kind's compiled Rust builder metadata, in `KINDS`' order.
            pub const BUILDERS: &[$crate::kind::BuilderInfo] = &[$(
                $crate::kind::BuilderInfo {
                    kind: $name,
                    variant: stringify!($v),
                    rust_type: stringify!($t),
                    ctors: <$t as $crate::kind::BuilderSpec>::CTORS,
                },
            )*];

            /// The block's `type`: a core kind's name, or an app's own.
            pub fn kind(&self) -> &str {
                match self {
                    $(Self::$v(_) => $name,)*
                    Self::App(b) => &b.kind,
                }
            }

            /// The block in `v` read as kind `kind`, so a misfit names its field; any other kind reads as an app's.
            pub fn read(kind: &str, mut v: serde_json::Value) -> Result<Block, serde_json::Error> {
                if let (true, Some(o)) = (Self::KINDS.contains(&kind), v.as_object_mut()) {
                    o.remove("type");
                }
                match kind {
                    $($name => serde_json::from_value::<$t>(v).map(|b| Self::$v(Box::new(b))),)*
                    _ => serde_json::from_value(v),
                }
            }

            /// The block's id, when it has one.
            pub fn id(&self) -> Option<&str> {
                match self {
                    $(Self::$v(b) => $crate::kind::Held::id(&**b),)*
                    Self::App(b) => b.id.as_deref(),
                }
            }

            /// The fields of a core kind its type lacks: kept on the wire, a fault in a server's own screen.
            pub fn more(&self) -> Option<&Fields> {
                match self {
                    $(Self::$v(b) => Some($crate::kind::Held::more(&**b)),)*
                    Self::App(_) => None,
                }
            }

            pub(crate) fn unfit(&self) -> Option<String> {
                match self {
                    $(Self::$v(b) => <$t as $crate::kind::Fit>::UNFIT.and_then(|f| f(b)),)*
                    Self::App(_) => None,
                }
            }

            pub(crate) fn fallback_of(kind: &str, o: &Fields) -> Option<$crate::kind::Fallback> {
                match kind {
                    $($name => <$t as $crate::kind::Fit>::FALLBACK.and_then(|f| {
                        let b = serde_json::from_value::<$t>(serde_json::Value::Object(o.clone())).ok()?;
                        Some(f(&b))
                    }),)*
                    _ => None,
                }
            }
        }
    };
}

macro_rules! fit {
    ($($t:ty),* $(,)?) => { $(impl $crate::kind::Fit for $t {})* };
}

macro_rules! listed {
    ($($at:literal: $(#[$a:meta])* $v:ident($t:ty) = $name:literal),+ $(,)?) => {};
}

macro_rules! old {
    ($was:literal $(. $field:literal)? => $write:literal, gone: $gone:literal) => {};
}

macro_rules! olds {
    ($($m:ident { $v:ident = $was:literal $(. $field:literal)? => $write:literal, $gone:literal })*) => {
        impl Block {
            /// The old names, from each kind file's `old!` line.
            pub const OLD: &[$crate::kind::Old] = &[$($crate::kind::Old { was: $was, field: [$(Some($field),)? None][0], write: $write, gone: $gone }),*];

            /// The block under today's names: an old one as the kind that took it; any other as it is.
            #[must_use]
            pub fn current(self) -> Block {
                match self {
                    $(Self::$v(b) => $m::current(b),)*
                    b => b,
                }
            }

            pub(crate) fn before(o: &mut Fields) {
                $($m::before(o);)*
            }
        }
    };
}

macro_rules! reads {
    ($k:ty: numbers $(, $read:ident => [$($t:ty),*])*) => {
        reads!($k: whole => [u8, u16, u32, u64, usize, i8, i16, i32, i64, isize], float => [f32, f64] $(, $read => [$($t),*])*);
    };
    ($k:ty: $($read:ident => [$($t:ty),*]),*) => {
        $($(
            #[cfg(feature = "input")]
            impl $crate::kind::FromField<$k> for $t {
                fn read(sent: &serde_json::Value) -> Result<Self, $crate::kind::Misfit> {
                    $crate::kind::sent::$read(sent)
                }
            }
        )*)*
    };
}
