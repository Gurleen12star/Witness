// Lists which picture each Visualization card needs, by shelf, for make.py.
import { LAB_CARDS } from "@witness/content";

const shelves = {};
for (const card of LAB_CARDS) (shelves[card.shelf] ??= []).push(card.sim);
console.log(JSON.stringify(shelves));
