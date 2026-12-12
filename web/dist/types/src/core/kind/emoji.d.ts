export declare const quickEmoji: readonly string[];
export declare const emojiGroups: readonly {
    name: string;
    emoji: readonly (readonly [string, string])[];
}[];
export declare const emojiName: (e: string) => string;
export declare const emojiFound: (q: string) => readonly {
    name: string;
    emoji: readonly (readonly [string, string])[];
}[];
