import type { FieldView } from "../render/field/_view.ts";
import { cascader } from "../render/field/cascader.ts";
import { colour } from "../render/field/colour.ts";
import { date } from "../render/field/date.ts";
import { number } from "../render/field/number.ts";
import { picker } from "../render/field/picker.ts";
import { scan } from "../render/field/scan.ts";
import { search } from "../render/field/search.ts";
import { secret } from "../render/field/secret.ts";
import { signature } from "../render/field/signature.ts";
import { slider } from "../render/field/slider.ts";
import { text } from "../render/field/text.ts";
import { tick } from "../render/field/tick.ts";
import { time } from "../render/field/time.ts";
import { toggle } from "../render/field/toggle.ts";
import { upload } from "../render/field/upload.ts";

export const views: Record<string, FieldView | undefined> = { cascader, colour, date, number, picker, scan, search, secret, signature, slider, text, tick, time, toggle, upload };
