import { type ReactNode } from "react";
import { type Media } from "../../../src/core/index.ts";
import type { V } from "../draw.ts";
import { type Attrs } from "../h.ts";
export declare function still(b: Media, hooks: Attrs, open?: boolean): ReactNode;
export declare function media({ b, hooks }: V<Media>): ReactNode;
