use proc_macro2::{Delimiter, Span, TokenStream, TokenTree};
use quote::{format_ident, quote, quote_spanned};
use syn::parse::{ParseStream, Parser};
use syn::punctuated::Punctuated;
use syn::spanned::Spanned;
use syn::{parse_macro_input, Data, DeriveInput, Error, Fields, Ident, LitStr, Token, Type};

/// `blocks::FromValues` for a struct with named fields: its `Form` fields and its read, from one list.
#[proc_macro_derive(FromValues, attributes(input))]
pub fn derive_from_values(input: proc_macro::TokenStream) -> proc_macro::TokenStream {
    let input = parse_macro_input!(input as DeriveInput);
    derive(&input).unwrap_or_else(Error::into_compile_error).into()
}

struct Input {
    ident: Ident,
    ty: Type,
    name: String,
    build: TokenStream,
    span: Span,
}

fn derive(input: &DeriveInput) -> syn::Result<TokenStream> {
    if !input.generics.params.is_empty() {
        return Err(Error::new(
            input.generics.span(),
            "a FromValues struct takes no generics",
        ));
    }
    let named = match &input.data {
        Data::Struct(s) => match &s.fields {
            Fields::Named(n) if !n.named.is_empty() => &n.named,
            _ => {
                return Err(Error::new(
                    input.ident.span(),
                    "FromValues needs a struct with named fields",
                ))
            }
        },
        _ => {
            return Err(Error::new(
                input.ident.span(),
                "FromValues needs a struct with named fields",
            ))
        }
    };
    let inputs = named.iter().map(field).collect::<syn::Result<Vec<_>>>()?;
    let me = &input.ident;
    let builds = inputs.iter().map(|i| &i.build);
    let takes = inputs.iter().map(|i| {
        let (ty, name, build) = (&i.ty, &i.name, &i.build);
        quote_spanned!(i.span=> r.take::<#ty, _>(#name, &#build))
    });
    let idents: Vec<_> = inputs.iter().map(|i| &i.ident).collect();
    Ok(quote! {
        impl ::blocks::input::FromValues for #me {
            fn fields() -> ::std::vec::Vec<::blocks::Field> {
                ::std::vec![#(::std::convert::Into::<::blocks::Field>::into(#builds)),*]
            }

            fn from_values(values: &::blocks::Fields) -> ::std::result::Result<Self, ::blocks::input::Invalid> {
                let mut r = ::blocks::input::Read::new(values);
                let got = (#(#takes,)*);
                match got {
                    (#(::std::option::Option::Some(#idents),)*) => ::std::result::Result::Ok(Self { #(#idents),* }),
                    _ => ::std::result::Result::Err(r.invalid()),
                }
            }
        }
    })
}

fn field(f: &syn::Field) -> syn::Result<Input> {
    let ident = f
        .ident
        .clone()
        .ok_or_else(|| Error::new(f.span(), "a field with no name"))?;
    let mut name = ident.to_string().trim_start_matches("r#").to_string();
    let mut kind: Option<(Ident, Vec<TokenStream>)> = None;
    let mut setters = vec![];
    for attr in f.attrs.iter().filter(|a| a.path().is_ident("input")) {
        attr.parse_nested_meta(|meta| {
            let key = meta.path.require_ident()?.clone();
            if meta.input.peek(Token![=]) {
                let value = item(meta.value()?)?;
                if key == "name" {
                    name = syn::parse2::<LitStr>(value)?.value();
                } else {
                    let value = listed(value)?;
                    setters.push(quote_spanned!(key.span()=> .#key(#value)));
                }
            } else if kind.is_some() {
                return Err(meta.error("one field type per field"));
            } else if meta.input.peek(syn::token::Paren) {
                let args;
                syn::parenthesized!(args in meta.input);
                kind = Some((
                    key,
                    Punctuated::<TokenStream, Token![,]>::parse_terminated_with(&args, item)?
                        .into_iter()
                        .collect(),
                ));
            } else {
                kind = Some((key, vec![]));
            }
            Ok(())
        })?;
    }
    let (word, args, number) = match kind {
        Some((word, args)) => (word, args, false),
        None => picked(&f.ty)?,
    };
    let span = word.span();
    let mut letters = word.to_string();
    if let Some(first) = letters.get_mut(..1) {
        first.make_ascii_uppercase();
    }
    let ty = format_ident!("{}Field", letters, span = span);
    let keyboard = number.then(|| quote!(.keyboard(::blocks::Keyboard::Number)));
    let build = quote_spanned!(span=> ::blocks::#ty::new(#name #(, #args)*) #keyboard #(#setters)*);
    Ok(Input {
        ident,
        ty: f.ty.clone(),
        name,
        build,
        span,
    })
}

fn item(input: ParseStream) -> syn::Result<TokenStream> {
    let mut tokens = TokenStream::new();
    while !input.is_empty() && !input.peek(Token![,]) {
        tokens.extend([input.parse::<TokenTree>()?]);
    }
    if tokens.is_empty() {
        return Err(input.error("a value"));
    }
    Ok(tokens)
}

fn listed(value: TokenStream) -> syn::Result<TokenStream> {
    let mut trees = value.clone().into_iter();
    match (trees.next(), trees.next()) {
        (Some(TokenTree::Group(g)), None) if g.delimiter() == Delimiter::Bracket => {
            let items = (|input: ParseStream| Punctuated::<TokenStream, Token![,]>::parse_terminated_with(input, item))
                .parse2(g.stream())?;
            let items = items.iter();
            Ok(quote!(::std::vec![#(::std::string::ToString::to_string(&#items)),*]))
        }
        _ => Ok(value),
    }
}

fn picked(mut ty: &Type) -> syn::Result<(Ident, Vec<TokenStream>, bool)> {
    while let Type::Path(p) = ty {
        let Some(last) = p.path.segments.last() else { break };
        let inner = match &last.arguments {
            syn::PathArguments::AngleBracketed(a) if last.ident == "Option" || last.ident == "Sometimes" => {
                a.args.iter().find_map(|g| match g {
                    syn::GenericArgument::Type(t) => Some(t),
                    _ => None,
                })
            }
            _ => None,
        };
        if let Some(inner) = inner {
            ty = inner;
            continue;
        }
        let word = last.ident.to_string();
        let number = matches!(
            word.as_str(),
            "u8" | "u16" | "u32" | "u64" | "usize" | "i8" | "i16" | "i32" | "i64" | "isize" | "f32" | "f64"
        );
        let kind = match word.as_str() {
            "String" => "text",
            "bool" => "toggle",
            _ if number => "text",
            _ => break,
        };
        return Ok((Ident::new(kind, ty.span()), vec![], number));
    }
    Err(Error::new(
        ty.span(),
        "name this field's type: #[input(picker)], #[input(slider(1, 50))], ...",
    ))
}
