import { readdirSync } from "node:fs";

/// Every probe module under `probe/`, by file name.
export const PROBES = await Promise.all(readdirSync(new URL("./probe/", import.meta.url)).sort().map((f) => import(`./probe/${f}`)));
