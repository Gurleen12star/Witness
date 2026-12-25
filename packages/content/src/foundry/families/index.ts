import type { Family } from "../kit.js";
import { ADVANCED } from "./advanced.js";
import { ARRAYS } from "./arrays.js";
import { BASICS } from "./basics.js";
import { BITS } from "./bits.js";
import { CN_FAMILIES } from "./cn.js";
import { DESCRIBE_FAMILIES } from "./data-describe.js";
import { MORE_DATA_FAMILIES } from "./data-more.js";
import { TOOL_FAMILIES } from "./data-tools.js";
import { DBMS_FAMILIES } from "./dbms.js";
import { DP } from "./dp.js";
import { GRAPHS } from "./graphs.js";
import { GREEDY } from "./greedy.js";
import { HASHING } from "./hashing.js";
import { LOW_FAMILIES } from "./hft-low.js";
import { HFT_MORE } from "./hft-more.js";
import { QUANT_FAMILIES } from "./hft-quant.js";
import { HEAPS } from "./heaps.js";
import { LISTS } from "./lists.js";
import { OOP_FAMILIES } from "./oop.js";
import { OS_FAMILIES } from "./os.js";
import { POINTERS } from "./pointers.js";
import { RECURSION } from "./recursion.js";
import { RULED_LISTS } from "./rules-lists.js";
import { RULED_MORE } from "./rules-more.js";
import { SEARCH } from "./search.js";
import { STACKS } from "./stacks.js";
import { STRINGS } from "./strings.js";
import { SYS_FAMILIES } from "./sys-design.js";
import { TEXTS } from "./texts.js";
import { TREES } from "./trees.js";

/** Every family, course by course in the order of the tracks. */
export const FAMILIES: readonly Family[] = [
  BASICS,
  RULED_MORE.basics,
  ARRAYS,
  RULED_LISTS.arrays,
  RULED_MORE.arrays,
  HASHING,
  RULED_LISTS.hashing,
  STRINGS,
  TEXTS,
  POINTERS,
  RULED_LISTS.pointers,
  SEARCH,
  RULED_LISTS.search,
  LISTS,
  RULED_MORE.lists,
  STACKS,
  RULED_LISTS.stacks,
  RECURSION,
  RULED_MORE.recursion,
  TREES,
  RULED_MORE.trees,
  HEAPS,
  RULED_MORE.heaps,
  GREEDY,
  RULED_MORE.greedy,
  GRAPHS,
  RULED_MORE.graphs,
  DP,
  RULED_MORE.dp,
  ADVANCED,
  BITS,
  OS_FAMILIES,
  OOP_FAMILIES,
  CN_FAMILIES,
  DBMS_FAMILIES,
  SYS_FAMILIES,
  DESCRIBE_FAMILIES,
  TOOL_FAMILIES,
  MORE_DATA_FAMILIES,
  QUANT_FAMILIES,
  LOW_FAMILIES,
  HFT_MORE,
].flat();
