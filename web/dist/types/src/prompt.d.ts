export declare function fill(from: Element, text: string): boolean;
export declare function onFill(at: Element | null, put: (text: string) => void): () => void;
export declare function fillInto<T extends Element>(box: T, ta: HTMLTextAreaElement): T;
export declare function roam(e: {
    key: string;
    target: EventTarget | null;
    preventDefault(): void;
}, box: HTMLElement): void;
