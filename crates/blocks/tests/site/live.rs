use blocks::site::{self, Drawn, Head, Live, Look, Site};
use blocks::{Block, Built, Row, Screen};

fn screen() -> Built {
    Built::of(
        &Screen::new()
            .id("home")
            .blocks(vec![Block::Row(Box::new(Row::new("Tom").id("r")))]),
    )
}

fn page(critical: &str, live: bool) -> String {
    let look = Look {
        schemes: blocks::theme::default().clone(),
        style: serde_json::from_str(include_str!("../../../../fixtures/styles/still.json")).unwrap(),
    };
    let drawn = Drawn {
        epoch: "e1",
        rev: 7,
        critical,
    };
    let site = Site {
        head: Head {
            title: "t",
            description: "d",
            canonical: "/",
            image: None,
            icon: None,
            lang: "en",
        },
        look: &look,
        css: &["/blocks.css", "/app.css"],
        action: "/act",
        live: live.then_some(Live {
            js: "/blocks.js",
            stream: "/stream",
            looks: &[],
            drawn: Some(drawn),
        }),
    };
    site::page(&screen(), &site)
}

#[test]
fn a_live_page_carries_the_screen_and_the_module_and_nothing_else() {
    let p = page("", true);
    assert_eq!(p.matches("<script").count(), 2);
    assert!(p.contains(">requestAnimationFrame(() => import(new URL(\"/blocks.js\", document.baseURI).href))</"));
    assert!(
        p.contains("<link rel=\"stylesheet\" href=\"/blocks.css\"><link rel=\"stylesheet\" href=\"/app.css\"></head>")
    );
    let at = "id=\"blocks-screen\" data-stream=\"/stream\" data-epoch=\"e1\" data-rev=\"7\" data-action=\"/act\" data-looks=\"{}\">";
    let json = p.split_once(at).unwrap().1.split_once("</script>").unwrap().0;
    assert!(!json.contains('<'), "{json}");
    let back: serde_json::Value = serde_json::from_str(json).unwrap();
    assert_eq!(&back, screen().value());
}

#[test]
fn a_drawn_page_with_critical_css_paints_before_any_sheet_or_script_loads() {
    let p = page(".row{gap:1px}</style>", true);
    let (head, body) = p.split_once("</head>").unwrap();
    assert!(head.contains(".row{gap:1px}\\3c /style></style>"), "{head}");
    assert!(
        head.ends_with("<noscript><link rel=\"stylesheet\" href=\"/blocks.css\"><link rel=\"stylesheet\" href=\"/app.css\"></noscript>"),
        "a sheet in the head outside noscript blocks first paint: {head}"
    );
    assert_eq!(head.matches("<link rel=\"stylesheet\"").count(), 2);
    let (drawn, after) = body.split_once("</main>").unwrap();
    assert!(!drawn.contains("<script") && !drawn.contains("<link"), "{drawn}");
    assert!(!after.contains(" src="), "{after}");
    assert!(after.ends_with(
        "<script type=\"module\">requestAnimationFrame(() => { for (const href of [\"/blocks.css\",\"/app.css\"]) document.head.append(Object.assign(document.createElement(\"link\"), { rel: \"stylesheet\", href })); import(new URL(\"/blocks.js\", document.baseURI).href); })</script></body></html>"
    ), "{after}");
    let still = page(".row{gap:1px}", false);
    assert!(
        !still.contains("gap:1px") && !still.contains("<noscript>") && !still.contains("<script"),
        "{still}"
    );
}
