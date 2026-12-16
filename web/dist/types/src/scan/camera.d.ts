type Opts = {
    label: string;
    ghost: {
        src: string;
        opacity: number;
    };
    w(key: string): string;
    pick(): void;
};
export declare function camera(o: Opts): Promise<Blob | undefined>;
export {};
