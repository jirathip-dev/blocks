use blocks_core::{Action, Answer, MediaType, Toast, Tone};

use crate::error::ActionError;

/// Encoded reply for `POST /action`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ActionResponse {
    pub status: u16,
    pub content_type: String,
    pub body: Vec<u8>,
}

pub(crate) fn decode_action(
    max_action_bytes: usize,
    content_type: Option<&str>,
    accept: Option<&str>,
    body: &[u8],
) -> Result<(MediaType, Action), ActionResponse> {
    let media = match MediaType::pick(accept.unwrap_or_default()) {
        Ok(m) => m,
        Err(outdated) => {
            return Err(ActionResponse {
                status: 406,
                content_type: "text/plain; charset=utf-8".into(),
                body: outdated.to_string().into_bytes(),
            });
        }
    };
    if body.len() > max_action_bytes {
        return Err(encode_toast(
            media,
            413,
            Toast::new("action body too large").tone(Tone::Bad),
        ));
    }
    let parsed = if is_form_content_type(content_type) {
        std::str::from_utf8(body)
            .map_err(|e| e.to_string())
            .and_then(|s| Action::from_form(s).map_err(|e| e.to_string()))
    } else {
        media.read::<Action>(body).map_err(|e| e.to_string())
    };
    match parsed {
        Ok(action) => Ok((media, action)),
        Err(msg) => Err(encode_toast(media, 400, Toast::new(msg).tone(Tone::Bad))),
    }
}

pub(crate) fn encode_answer(media: MediaType, result: Result<Answer, ActionError>) -> ActionResponse {
    match result {
        Ok(answer) => encode_payload(media, 200, &answer),
        Err(err) => {
            let status = err.status();
            encode_toast(media, status, err.into_toast())
        }
    }
}

fn encode_toast(media: MediaType, status: u16, toast: Toast) -> ActionResponse {
    let answer = Answer {
        toast: Some(toast),
        ..Answer::default()
    };
    encode_payload(media, status, &answer)
}

fn encode_payload(media: MediaType, status: u16, answer: &Answer) -> ActionResponse {
    match media.write(answer) {
        Ok(body) => ActionResponse {
            status,
            content_type: media.to_string(),
            body,
        },
        Err(err) => ActionResponse {
            status: 500,
            content_type: "text/plain; charset=utf-8".into(),
            body: err.to_string().into_bytes(),
        },
    }
}

fn is_form_content_type(content_type: Option<&str>) -> bool {
    let Some(ct) = content_type else {
        return false;
    };
    let essence = ct.split(';').next().unwrap_or_default().trim();
    essence.eq_ignore_ascii_case("application/x-www-form-urlencoded")
}
