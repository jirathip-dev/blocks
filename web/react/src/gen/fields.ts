import type { FieldView } from "../fields/_view.ts";
import { cascader } from "../fields/cascader.ts";
import { colour } from "../fields/colour.ts";
import { date } from "../fields/date.ts";
import { number } from "../fields/number.ts";
import { picker } from "../fields/picker.ts";
import { scan } from "../fields/scan.ts";
import { search } from "../fields/search.ts";
import { secret } from "../fields/secret.ts";
import { signature } from "../fields/signature.ts";
import { slider } from "../fields/slider.ts";
import { text } from "../fields/text.ts";
import { tick } from "../fields/tick.ts";
import { time } from "../fields/time.ts";
import { toggle } from "../fields/toggle.ts";
import { upload } from "../fields/upload.ts";

export const views: Record<string, FieldView | undefined> = { cascader, colour, date, number, picker, scan, search, secret, signature, slider, text, tick, time, toggle, upload };
