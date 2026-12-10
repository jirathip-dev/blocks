export declare const faceStates: readonly ["idle", "working", "done", "needs", "fail"];
export type FaceState = (typeof faceStates)[number];
export declare const faceName: (face: string | null | undefined, seed: string) => string;
export declare const faceState: (state: string | null | undefined) => FaceState;
export declare function faceFrames(face: string | null | undefined, seed: string, state: FaceState): string[];
