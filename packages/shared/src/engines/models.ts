import type { DaxCell, DaxModel } from "./dax.js";

/**
 * The data behind the DAX lessons and problems: a chain of shops as a star schema. Invented, small
 * enough to check by hand, and long enough for a year against the year before. The second model has
 * the same tables with other numbers: what the hidden tests use.
 */
const CITIES: [string, string][] = [
  ["Pune", "West"],
  ["Mumbai", "West"],
  ["Delhi", "North"],
  ["Jaipur", "North"],
  ["Chennai", "South"],
];
const PRODUCTS: [string, string, number, number][] = [
  ["Tea", "Grocery", 40, 28],
  ["Rice", "Grocery", 60, 45],
  ["Oil", "Grocery", 150, 120],
  ["Lamp", "Home", 450, 300],
  ["Chair", "Home", 1900, 1200],
  ["Pen", "Office", 10, 4],
  ["Diary", "Office", 120, 70],
];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The same numbers every time for the same seed. */
function numbers(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff;
    return Math.floor((state / 0x80000000) * below);
  };
}

function shops(seed: number, orders: number): DaxModel {
  const pick = numbers(seed);
  const start = Date.UTC(2025, 0, 1);
  const day = (n: number) => new Date(start + n * 86_400_000).toISOString().slice(0, 10);
  const dates = Array.from({ length: 730 }, (_, n): DaxCell[] => {
    const date = day(n);
    const month = Number(date.slice(5, 7));
    return [
      date,
      Number(date.slice(0, 4)),
      QUARTERS[Math.floor((month - 1) / 3)] ?? "",
      month,
      MONTHS[month - 1] ?? "",
    ];
  });
  const sales = Array.from({ length: orders }, (_, i): DaxCell[] => {
    const product = pick(PRODUCTS.length);
    const units = 1 + pick(product === 4 ? 2 : 9);
    const off = pick(4) === 0 ? 10 : 0;
    const price = PRODUCTS[product]?.[2] ?? 0;
    return [
      1001 + i,
      day(Math.floor(((i + pick(3)) * 725) / orders)),
      product + 1,
      1 + pick(CITIES.length),
      units,
      (units * price * (100 - off)) / 100,
      off,
    ];
  });
  return {
    tables: {
      Sales: {
        columns: ["OrderID", "Date", "ProductID", "StoreID", "Units", "Amount", "Discount"],
        rows: sales,
      },
      Products: {
        columns: ["ProductID", "Product", "Category", "Price", "Cost"],
        rows: PRODUCTS.map(([name, category, price, cost], i) => [
          i + 1,
          name,
          category,
          price,
          cost,
        ]),
      },
      Stores: {
        columns: ["StoreID", "City", "Region"],
        rows: CITIES.map(([city, region], i) => [i + 1, city, region]),
      },
      Dates: { columns: ["Date", "Year", "Quarter", "MonthNo", "Month"], rows: dates },
    },
    relations: [
      { from: ["Sales", "ProductID"], to: ["Products", "ProductID"] },
      { from: ["Sales", "StoreID"], to: ["Stores", "StoreID"] },
      { from: ["Sales", "Date"], to: ["Dates", "Date"] },
    ],
  };
}

export const DAX_MODEL_IDS = ["shops", "shops-other"] as const;
export type DaxModelId = (typeof DAX_MODEL_IDS)[number];
const built = new Map<DaxModelId, DaxModel>();
export function daxModel(id: DaxModelId): DaxModel {
  const known = built.get(id);
  if (known) return known;
  const model = id === "shops" ? shops(20260, 60) : shops(777, 85);
  built.set(id, model);
  return model;
}
