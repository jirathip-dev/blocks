import type { Figure, Person, Row } from "../gen/types.ts";
export declare function stack(f: Figure): {
    faces: Person[];
    more: number | null;
};
export declare function said(f: Figure, th?: boolean): string;
export declare function unread(r: Row, th?: boolean): string;
export declare function arrival(key: string, on: boolean): "playing" | "done" | null;
export declare function arriving(key: string, on: boolean): "playing" | "done" | null;
export declare function drawn(f: Figure | null | undefined): number;
