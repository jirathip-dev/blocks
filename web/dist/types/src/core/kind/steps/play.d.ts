import type { Fault } from "../../../gen/shapes.ts";
import type { Lit, Steps, Storyline } from "../../../gen/types.ts";
export type Story = Steps & {
    stories: Storyline[];
};
export type At = readonly [number, number];
export declare const isStory: (o: Record<string, unknown>) => o is Record<string, unknown> & Story;
export declare function storyAt(b: Story, held: unknown): At;
export declare const storyHeld: (b: Story, [i, n]: At) => string;
export declare function storyHidden(b: Story, [i, n]: At): Set<string>;
export declare function storyMoods(b: Story, [i, n]: At): Map<string, string | null>;
export declare function storyLit(b: Story, n: number): number | undefined;
export declare function storyLine(b: Story, [i, n]: At): string;
export declare function storyNext(b: Story, [i, n]: At): At | null;
export declare function storySeed(b: Record<string, unknown>, s: Record<string, Lit>): void;
export declare function storyHides(b: Record<string, unknown>, s: Record<string, Lit>, id: string | undefined, hidden: Set<string>): void;
export declare function storyUnfit(s: Record<string, unknown>): string | undefined;
export declare class StoryRefs {
    named: [string, string][];
    moods: string[];
    messages: Set<string>;
    walk(kind: string, o: Record<string, unknown>, id: string | undefined, keys: string[]): void;
    faults(ids: ReadonlyMap<string, string>): Fault[];
}
