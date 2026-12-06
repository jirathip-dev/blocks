export type Commands = ReturnType<typeof commands>;
type Opts = {
    label: string;
    key: string;
    body: HTMLElement;
    read: (q: string) => void;
    stop: () => void;
};
export declare function commands(o: Opts): {
    box: HTMLDialogElement;
    button: () => (HTMLAnchorElement & {
        href: string;
        target: string;
        rel: string;
    }) | (HTMLButtonElement & {
        type: string;
    });
    close: () => void;
    drawn: () => void;
    end(): void;
};
export {};
