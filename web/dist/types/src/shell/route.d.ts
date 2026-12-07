export type Route = {
    node: string;
    rest?: string;
    query?: string;
    detail?: string;
};
export declare function parse(hash: string): Route;
export declare function format(r: Route): string;
export declare function current(r: Route, hrefs: string[]): number | undefined;
