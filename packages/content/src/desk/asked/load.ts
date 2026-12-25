import type { DeskCourseId } from "@witness/shared";
import type { AskedRow } from "./parse.js";

/** Written by `pnpm gen:desk`: don't edit. */
export const ASKED_FILES: Partial<
  Record<DeskCourseId, () => Promise<{ ASKED: AskedRow[] }>>
> = {
  excel: () => import("./text/excel.js"),
  descriptive: () => import("./text/descriptive.js"),
  power_bi: () => import("./text/power_bi.js"),
  product_analytics: () => import("./text/product_analytics.js"),
  predictive: () => import("./text/predictive.js"),
  os: () => import("./text/os.js"),
  oop: () => import("./text/oop.js"),
  cn: () => import("./text/cn.js"),
  dbms: () => import("./text/dbms.js"),
  sys_design: () => import("./text/sys_design.js"),
  hft_markets: () => import("./text/hft_markets.js"),
  hft_mental: () => import("./text/hft_mental.js"),
  hft_prob: () => import("./text/hft_prob.js"),
  hft_stats: () => import("./text/hft_stats.js"),
  hft_options: () => import("./text/hft_options.js"),
  hft_cpp: () => import("./text/hft_cpp.js"),
  hft_lowlat: () => import("./text/hft_lowlat.js"),
  hft_systems: () => import("./text/hft_systems.js"),
};
