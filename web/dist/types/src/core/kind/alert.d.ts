import type { Alert } from "../../gen/types.ts";
export declare const alertMark: (b: Alert) => string;
export declare const alertDismiss: (b: Alert) => string | null;
export declare const alertDismissible: (b: Alert) => boolean;
