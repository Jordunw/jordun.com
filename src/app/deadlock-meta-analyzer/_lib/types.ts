/* eslint-disable @typescript-eslint/no-explicit-any */
// Result rows and the page meta come from the deadlock-analysis exporter (python -m dla.dashboard) as
// loosely typed JSON; the tabs read named columns from them.
export type V = any;
export type Row = Record<string, any>;
export type Meta = Record<string, any>;
