use std::io::Cursor;

use egui::ColorImage;
use image::imageops::FilterType;
use image::{DynamicImage, ImageDecoder, ImageReader, Limits};

const MOST_SIDE: u32 = 16_384;
const MOST_BYTES: u64 = 256 << 20;

pub(super) fn decode(bytes: &[u8], long: u32) -> Option<ColorImage> {
    let format = image::guess_format(bytes).ok()?;
    let mut reader = ImageReader::with_format(Cursor::new(bytes), format);
    let mut limits = Limits::default();
    limits.max_image_width = Some(MOST_SIDE);
    limits.max_image_height = Some(MOST_SIDE);
    limits.max_alloc = Some(MOST_BYTES);
    reader.limits(limits);
    let mut decoder = reader.into_decoder().ok()?;
    let orientation = decoder.orientation().ok()?;
    let mut picture = DynamicImage::from_decoder(decoder).ok()?;
    picture.apply_orientation(orientation);
    if picture.width() > long || picture.height() > long {
        picture = picture.resize(long, long, FilterType::Triangle);
    }
    let rgba = picture.into_rgba8();
    let shape = [
        usize::try_from(rgba.width()).ok()?,
        usize::try_from(rgba.height()).ok()?,
    ];
    Some(ColorImage::from_rgba_unmultiplied(shape, rgba.as_raw()))
}
