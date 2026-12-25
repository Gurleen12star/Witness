import type { Family } from "../kit.js";
import { ADVANCED } from "./advanced.js";
import { ARRAYS } from "./arrays.js";
import { BASICS } from "./basics.js";
import { BITS } from "./bits.js";
import { DP } from "./dp.js";
import { GRAPHS } from "./graphs.js";
import { GREEDY } from "./greedy.js";
import { HASHING } from "./hashing.js";
import { HEAPS } from "./heaps.js";
import { LISTS } from "./lists.js";
import { POINTERS } from "./pointers.js";
import { RECURSION } from "./recursion.js";
import { RULED_LISTS } from "./rules-lists.js";
import { RULED_MORE } from "./rules-more.js";
import { SEARCH } from "./search.js";
import { STACKS } from "./stacks.js";
import { STRINGS } from "./strings.js";
import { TEXTS } from "./texts.js";
import { TREES } from "./trees.js";

/** Every family, course by course in the order of the DSA track. */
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
].flat();
