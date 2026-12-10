import { describe, expect, it } from "vitest";
import { MONGO_RUNTIME } from "./mongo.js";

/** A fresh database for each test: the runtime run in a function of its own. */
function fresh() {
  const lines: string[] = [];
  const scope = new Function(
    "console",
    `${MONGO_RUNTIME}; return { db, print, __mongo, ObjectId };`,
  )({
    log: (line: string) => lines.push(line),
  }) as {
    db: any;
    print: (...a: unknown[]) => void;
    __mongo: (spec: unknown) => unknown;
    ObjectId: new (v?: string) => { toString(): string };
  };
  return { ...scope, lines };
}

const PEOPLE = [
  { name: "Asha", city: "Pune", age: 21, tags: ["js", "css"], marks: { maths: 91, cs: 88 } },
  { name: "Ravi", city: "Delhi", age: 19, tags: ["js"], marks: { maths: 72, cs: 95 } },
  { name: "Meena", city: "Pune", age: 23, tags: [], marks: { maths: 85, cs: 60 } },
  {
    name: "Arjun",
    city: "Chennai",
    age: 20,
    tags: ["sql", "js", "css"],
    marks: { maths: 40, cs: 70 },
  },
];

function seeded() {
  const m = fresh();
  m.db.people.insertMany(PEOPLE);
  return m;
}

const names = (cursor: { toArray(): any[] }) => cursor.toArray().map((doc) => doc.name);

describe("inserting", () => {
  it("gives every document an _id and counts them", () => {
    const { db } = fresh();
    const one = db.pets.insertOne({ name: "Moti" });
    expect(one.acknowledged).toBe(true);
    expect(String(one.insertedId)).toMatch(/^[0-9a-f]{24}$/);
    const many = db.pets.insertMany([{ name: "Chintu" }, { name: "Bholu" }]);
    expect(Object.keys(many.insertedIds)).toEqual(["0", "1"]);
    expect(db.pets.countDocuments()).toBe(3);
  });

  it("refuses a repeated _id and a repeated unique value", () => {
    const { db } = fresh();
    db.u.insertOne({ _id: 1, email: "a@x.in" });
    expect(() => db.u.insertOne({ _id: 1 })).toThrow(
      /E11000 duplicate key error collection: u index: _id_/,
    );
    db.u.createIndex({ email: 1 }, { unique: true });
    expect(() => db.u.insertOne({ email: "a@x.in" })).toThrow(
      /index: email_1 dup key: \{ email: "a@x.in" \}/,
    );
  });

  it("keeps what you inserted safe from later changes to your variable", () => {
    const { db } = fresh();
    const doc = { name: "A", list: [1] };
    db.t.insertOne(doc);
    doc.list.push(2);
    expect(db.t.findOne({}).list).toEqual([1]);
  });
});

describe("find", () => {
  it("matches equality, comparison, $in, $ne, $exists and logic", () => {
    const { db } = seeded();
    expect(names(db.people.find({ city: "Pune" }))).toEqual(["Asha", "Meena"]);
    expect(names(db.people.find({ age: { $gte: 21 } }))).toEqual(["Asha", "Meena"]);
    expect(names(db.people.find({ age: { $gt: 19, $lt: 23 } }))).toEqual(["Asha", "Arjun"]);
    expect(names(db.people.find({ city: { $in: ["Delhi", "Chennai"] } }))).toEqual([
      "Ravi",
      "Arjun",
    ]);
    expect(names(db.people.find({ city: { $ne: "Pune" } }))).toEqual(["Ravi", "Arjun"]);
    expect(names(db.people.find({ nick: { $exists: false } }))).toHaveLength(4);
    expect(names(db.people.find({ $or: [{ city: "Delhi" }, { age: 23 }] }))).toEqual([
      "Ravi",
      "Meena",
    ]);
    expect(names(db.people.find({ $and: [{ city: "Pune" }, { age: { $lt: 22 } }] }))).toEqual([
      "Asha",
    ]);
    expect(names(db.people.find({ $nor: [{ city: "Pune" }] }))).toEqual(["Ravi", "Arjun"]);
  });

  it("reaches into sub-documents and arrays", () => {
    const { db } = seeded();
    expect(names(db.people.find({ "marks.maths": { $gt: 80 } }))).toEqual(["Asha", "Meena"]);
    expect(names(db.people.find({ tags: "css" }))).toEqual(["Asha", "Arjun"]);
    expect(names(db.people.find({ tags: { $all: ["js", "css"] } }))).toEqual(["Asha", "Arjun"]);
    expect(names(db.people.find({ tags: { $size: 0 } }))).toEqual(["Meena"]);
    expect(names(db.people.find({ tags: { $in: ["sql"] } }))).toEqual(["Arjun"]);
  });

  it("does $elemMatch on arrays of sub-documents", () => {
    const { db } = fresh();
    db.o.insertMany([
      {
        id: 1,
        items: [
          { sku: "a", qty: 1 },
          { sku: "b", qty: 5 },
        ],
      },
      { id: 2, items: [{ sku: "a", qty: 9 }] },
    ]);
    expect(
      db.o
        .find({ items: { $elemMatch: { sku: "a", qty: { $gt: 5 } } } })
        .toArray()
        .map((d: any) => d.id),
    ).toEqual([2]);
    expect(db.o.find({ "items.sku": "a", "items.qty": 5 }).toArray()).toHaveLength(1);
  });

  it("matches text with $regex and with a regular expression", () => {
    const { db } = seeded();
    expect(names(db.people.find({ name: /^A/ }))).toEqual(["Asha", "Arjun"]);
    expect(names(db.people.find({ name: { $regex: "^a", $options: "i" } }))).toEqual([
      "Asha",
      "Arjun",
    ]);
  });

  it("does not compare across types", () => {
    const { db } = fresh();
    db.t.insertMany([{ v: 5 }, { v: "5" }, { v: null }]);
    expect(db.t.find({ v: { $gt: 1 } }).toArray()).toHaveLength(1);
    expect(db.t.find({ v: null }).toArray()).toHaveLength(1);
  });

  it("sorts, skips, limits and projects", () => {
    const { db } = seeded();
    expect(names(db.people.find().sort({ age: -1 }))).toEqual(["Meena", "Asha", "Arjun", "Ravi"]);
    expect(names(db.people.find().sort({ city: 1, age: -1 }))).toEqual([
      "Arjun",
      "Ravi",
      "Meena",
      "Asha",
    ]);
    expect(names(db.people.find().sort({ age: 1 }).skip(1).limit(2))).toEqual(["Arjun", "Asha"]);
    expect(db.people.find({ name: "Asha" }, { name: 1, city: 1, _id: 0 }).toArray()).toEqual([
      { name: "Asha", city: "Pune" },
    ]);
    const without = db.people.findOne({ name: "Asha" }, { tags: 0, marks: 0, age: 0 });
    expect(Object.keys(without).sort()).toEqual(["_id", "city", "name"]);
    expect(db.people.findOne({ name: "Nobody" })).toBeNull();
    expect(() => db.people.find({}, { name: 1, age: 0 }).toArray()).toThrow(/exclusion/);
  });

  it("counts and lists distinct values", () => {
    const { db } = seeded();
    expect(db.people.countDocuments({ city: "Pune" })).toBe(2);
    expect(db.people.estimatedDocumentCount()).toBe(4);
    expect(db.people.distinct("city")).toEqual(["Chennai", "Delhi", "Pune"]);
    expect(db.people.distinct("tags")).toEqual(["css", "js", "sql"]);
  });

  it("returns copies, so changing a result changes nothing", () => {
    const { db } = seeded();
    const doc = db.people.findOne({ name: "Asha" });
    doc.age = 99;
    expect(db.people.findOne({ name: "Asha" }).age).toBe(21);
  });

  it("explains an unknown operator", () => {
    const { db } = seeded();
    expect(() => db.people.find({ age: { $gtt: 1 } }).toArray()).toThrow("unknown operator: $gtt");
  });
});

describe("update and delete", () => {
  it("sets, increments and removes fields", () => {
    const { db } = seeded();
    const result = db.people.updateOne(
      { name: "Asha" },
      { $set: { city: "Mumbai" }, $inc: { age: 1 }, $unset: { tags: "" } },
    );
    expect(result).toMatchObject({ matchedCount: 1, modifiedCount: 1 });
    const asha = db.people.findOne({ name: "Asha" });
    expect(asha).toMatchObject({ city: "Mumbai", age: 22 });
    expect("tags" in asha).toBe(false);
  });

  it("counts a match that changed nothing as matched but not modified", () => {
    const { db } = seeded();
    expect(db.people.updateOne({ name: "Asha" }, { $set: { city: "Pune" } })).toMatchObject({
      matchedCount: 1,
      modifiedCount: 0,
    });
  });

  it("updates many, with nested paths and array operators", () => {
    const { db } = seeded();
    expect(
      db.people.updateMany({ city: "Pune" }, { $set: { "marks.cs": 100 }, $push: { tags: "new" } })
        .modifiedCount,
    ).toBe(2);
    expect(db.people.findOne({ name: "Meena" })).toMatchObject({
      marks: { maths: 85, cs: 100 },
      tags: ["new"],
    });
    db.people.updateOne({ name: "Asha" }, { $addToSet: { tags: "js" } });
    expect(db.people.findOne({ name: "Asha" }).tags).toEqual(["js", "css", "new"]);
    db.people.updateOne({ name: "Asha" }, { $pull: { tags: "css" }, $pop: { tags: 1 } });
    expect(db.people.findOne({ name: "Asha" }).tags).toEqual(["js"]);
    db.people.updateOne(
      { name: "Ravi" },
      {
        $push: { tags: { $each: ["a", "b"] } },
        $min: { age: 18 },
        $max: { age: 10 },
        $mul: { age: 2 },
        $rename: { city: "town" },
      },
    );
    expect(db.people.findOne({ name: "Ravi" })).toMatchObject({
      tags: ["js", "a", "b"],
      age: 36,
      town: "Delhi",
    });
  });

  it("inserts on upsert, with the filter's fields", () => {
    const { db } = fresh();
    const r = db.t.updateOne(
      { sku: "x1" },
      { $set: { qty: 5 }, $setOnInsert: { made: true } },
      { upsert: true },
    );
    expect(r).toMatchObject({ matchedCount: 0, upsertedCount: 1 });
    expect(db.t.findOne({ sku: "x1" })).toMatchObject({ sku: "x1", qty: 5, made: true });
    const again = db.t.updateOne(
      { sku: "x1" },
      { $set: { qty: 6 }, $setOnInsert: { made: false } },
      { upsert: true },
    );
    expect(again.upsertedCount).toBe(0);
    expect(db.t.findOne({ sku: "x1" })).toMatchObject({ qty: 6, made: true });
  });

  it("insists on update operators, and protects _id", () => {
    const { db } = seeded();
    expect(() => db.people.updateOne({ name: "Asha" }, { city: "X" })).toThrow(
      "Update document requires atomic operators",
    );
    expect(() => db.people.updateOne({ name: "Asha" }, { $set: { _id: 5 } })).toThrow(
      /immutable field '_id'/,
    );
    expect(() => db.people.updateOne({ name: "Asha" }, { $inc: { name: 1 } })).toThrow(
      /non-numeric/,
    );
  });

  it("replaces and finds-and-updates", () => {
    const { db } = seeded();
    db.people.replaceOne({ name: "Ravi" }, { name: "Ravi K", city: "Goa" });
    expect(db.people.findOne({ name: "Ravi K" })).toMatchObject({ city: "Goa" });
    const after = db.people.findOneAndUpdate(
      { name: "Asha" },
      { $inc: { age: 1 } },
      { returnDocument: "after" },
    );
    expect(after.age).toBe(22);
  });

  it("deletes one or many", () => {
    const { db } = seeded();
    expect(db.people.deleteOne({ city: "Pune" }).deletedCount).toBe(1);
    expect(db.people.deleteMany({ city: "Pune" }).deletedCount).toBe(1);
    expect(db.people.deleteMany({ city: "Nowhere" }).deletedCount).toBe(0);
    expect(db.people.countDocuments()).toBe(2);
  });
});

describe("aggregate", () => {
  const orders = [
    {
      customer: "Asha",
      city: "Pune",
      items: [
        { sku: "a", qty: 2, price: 10 },
        { sku: "b", qty: 1, price: 30 },
      ],
      status: "paid",
    },
    { customer: "Ravi", city: "Delhi", items: [{ sku: "a", qty: 5, price: 10 }], status: "paid" },
    { customer: "Asha", city: "Pune", items: [{ sku: "c", qty: 1, price: 99 }], status: "open" },
  ];
  const make = () => {
    const m = fresh();
    m.db.orders.insertMany(orders);
    m.db.customers.insertMany([
      { name: "Asha", vip: true },
      { name: "Ravi", vip: false },
    ]);
    return m;
  };

  it("matches, groups and sorts", () => {
    const { db } = make();
    const out = db.orders
      .aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: "$city", orders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray();
    expect(out).toEqual([
      { _id: "Delhi", orders: 1 },
      { _id: "Pune", orders: 1 },
    ]);
  });

  it("unwinds, computes and groups for a total", () => {
    const { db } = make();
    const out = db.orders
      .aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: "$customer",
            spent: { $sum: { $multiply: ["$items.qty", "$items.price"] } },
            skus: { $addToSet: "$items.sku" },
          },
        },
        { $sort: { spent: -1 } },
      ])
      .toArray();
    expect(out).toEqual([
      { _id: "Asha", spent: 149, skus: ["a", "b", "c"] },
      { _id: "Ravi", spent: 50, skus: ["a"] },
    ]);
  });

  it("projects computed fields, averages and counts", () => {
    const { db } = make();
    expect(
      db.orders
        .aggregate([
          { $project: { _id: 0, customer: 1, lines: { $size: "$items" } } },
          { $limit: 2 },
        ])
        .toArray(),
    ).toEqual([
      { customer: "Asha", lines: 2 },
      { customer: "Ravi", lines: 1 },
    ]);
    expect(
      db.orders
        .aggregate([
          { $group: { _id: null, n: { $sum: 1 }, avgLines: { $avg: { $size: "$items" } } } },
        ])
        .toArray(),
    ).toEqual([{ _id: null, n: 3, avgLines: 4 / 3 }]);
    expect(db.orders.aggregate([{ $count: "total" }]).toArray()).toEqual([{ total: 3 }]);
  });

  it("looks up another collection", () => {
    const { db } = make();
    const out = db.orders
      .aggregate([
        { $lookup: { from: "customers", localField: "customer", foreignField: "name", as: "who" } },
        { $unwind: "$who" },
        { $match: { "who.vip": true } },
        { $project: { _id: 0, customer: 1, vip: "$who.vip" } },
      ])
      .toArray();
    expect(out).toEqual([
      { customer: "Asha", vip: true },
      { customer: "Asha", vip: true },
    ]);
  });

  it("names a stage it doesn't have", () => {
    const { db } = make();
    expect(() => db.orders.aggregate([{ $merge: {} }]).toArray()).toThrow(
      "Unrecognized pipeline stage name: '$merge'",
    );
  });
});

describe("the harness", () => {
  it("answers hidden questions as plain JSON, with ids as text", () => {
    const { db, __mongo } = seeded();
    expect(
      __mongo({
        c: "people",
        find: { city: "Pune" },
        project: { name: 1, _id: 0 },
        sort: { name: 1 },
      }),
    ).toEqual([{ name: "Asha" }, { name: "Meena" }]);
    expect(__mongo({ c: "people", count: {} })).toBe(4);
    expect(__mongo({ c: "people", distinct: "city" })).toEqual(["Chennai", "Delhi", "Pune"]);
    expect(typeof (__mongo({ c: "people", find: { name: "Asha" } }) as any[])[0]._id).toBe(
      "string",
    );
    db.people.createIndex({ name: 1 }, { unique: true });
    expect(__mongo({ c: "people", indexes: true })).toEqual(["_id_", "name_1"]);
  });

  it("says whether a collection would refuse a document, and leaves nothing behind", () => {
    const { db, __mongo } = fresh();
    db.u.createIndex({ sku: 1 }, { unique: true });
    db.u.insertOne({ sku: "a" });
    expect(__mongo({ c: "u", tryInsert: { sku: "a" } })).toEqual({
      refused: true,
      duplicate: true,
    });
    expect(__mongo({ c: "u", tryInsert: { sku: "b" } })).toEqual({ refused: false });
    expect(db.u.countDocuments()).toBe(1);
  });

  it("prints values as one line of JSON", () => {
    const { print, lines } = fresh();
    print("hello", { a: 1 }, [1, 2]);
    expect(lines).toEqual(['hello {"a":1} [1,2]']);
  });

  it("makes the same ids in every fresh database", () => {
    const a = fresh();
    const b = fresh();
    expect(String(a.db.t.insertOne({}).insertedId)).toBe(String(b.db.t.insertOne({}).insertedId));
  });
});

describe("field paths through lists of documents", () => {
  it("$sum and $size read every embedded value, as MongoDB does", () => {
    const { db } = fresh();
    db.o.insertOne({ items: [{ qty: 2 }, { qty: 5 }, { sku: "none" }] });
    const [row] = db.o
      .aggregate([{ $project: { _id: 0, total: { $sum: "$items.qty" }, n: { $size: "$items" } } }])
      .toArray();
    expect(row).toEqual({ total: 7, n: 3 });
  });

  it("lists the values of one field with $max, and keeps plain paths as they were", () => {
    const { db, __mongo } = fresh();
    db.o.insertOne({ a: { b: 4 }, items: [{ qty: 2 }, { qty: 9 }] });
    const [row] = db.o
      .aggregate([{ $project: { _id: 0, most: { $max: "$items.qty" }, b: "$a.b" } }])
      .toArray();
    expect(row).toEqual({ most: 9, b: 4 });
    expect(__mongo({ c: "o", count: {} })).toBe(1);
  });

  it("answers questions about index keys in order", () => {
    const { db, __mongo } = fresh();
    db.s.createIndex({ course: 1, marks: -1 }, { name: "course_marks" });
    expect(__mongo({ c: "s", indexKeys: true })).toEqual([["_id:1"], ["course:1", "marks:-1"]]);
  });
});
