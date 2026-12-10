/** The small databases the MongoDB practice problems start from. */
export const DATASETS = {
  students: {
    note: "students: { name, city, course, marks }. Pooja's marks are not in yet (null).",
    seed: `db.students.insertMany([
  { name: "Asha", city: "Pune", course: "CS", marks: 91 },
  { name: "Ravi", city: "Chennai", course: "CS", marks: 78 },
  { name: "Meena", city: "Pune", course: "EC", marks: 85 },
  { name: "Karan", city: "Delhi", course: "EC", marks: 62 },
  { name: "Divya", city: "Chennai", course: "CS", marks: 88 },
  { name: "Imran", city: "Delhi", course: "ME", marks: 55 },
  { name: "Sneha", city: "Pune", course: "ME", marks: 73 },
  { name: "Arjun", city: "Chennai", course: "EC", marks: 91 },
  { name: "Pooja", city: "Delhi", course: "CS", marks: null }
]);`,
  },
  shop: {
    note: "customers: { _id, name, city, vip }.  orders: { _id, customerId, status, amount, items: [{ sku, qty, price }] }.",
    seed: `db.customers.insertMany([
  { _id: 1, name: "Anil", city: "Mumbai", vip: true },
  { _id: 2, name: "Bina", city: "Pune", vip: false },
  { _id: 3, name: "Chetan", city: "Mumbai", vip: true },
  { _id: 4, name: "Dia", city: "Kochi", vip: false }
]);
db.orders.insertMany([
  { _id: 1, customerId: 1, status: "paid", amount: 500, items: [{ sku: "PEN", qty: 10, price: 10 }, { sku: "BAG", qty: 1, price: 400 }] },
  { _id: 2, customerId: 1, status: "paid", amount: 1200, items: [{ sku: "LAMP", qty: 1, price: 1200 }] },
  { _id: 3, customerId: 2, status: "shipped", amount: 300, items: [{ sku: "PEN", qty: 30, price: 10 }] },
  { _id: 4, customerId: 3, status: "paid", amount: 800, items: [{ sku: "BAG", qty: 2, price: 400 }] },
  { _id: 5, customerId: 3, status: "cancelled", amount: 200, items: [{ sku: "PEN", qty: 20, price: 10 }] },
  { _id: 6, customerId: 1, status: "paid", amount: 150, items: [{ sku: "PEN", qty: 15, price: 10 }] },
  { _id: 7, customerId: 2, status: "paid", amount: 1250, items: [{ sku: "LAMP", qty: 1, price: 1200 }, { sku: "PEN", qty: 5, price: 10 }] }
]);`,
  },
  movies: {
    note: "movies: { title, year, genres: [text], rating, director, minutes }.",
    seed: `db.movies.insertMany([
  { title: "Monsoon Road", year: 1999, genres: ["drama", "romance"], rating: 7.4, director: "Leela Rao", minutes: 142 },
  { title: "The Last Bus", year: 2004, genres: ["thriller"], rating: 8.1, director: "Omar Dutt", minutes: 118 },
  { title: "Chai Wars", year: 2008, genres: ["comedy"], rating: 6.8, director: "Leela Rao", minutes: 101 },
  { title: "Paper Boats", year: 2011, genres: ["drama", "family"], rating: 8.4, director: "Sunil Mehra", minutes: 133 },
  { title: "Night Market", year: 2013, genres: ["thriller", "crime"], rating: 7.9, director: "Omar Dutt", minutes: 127 },
  { title: "Kite Season", year: 2015, genres: ["family", "comedy"], rating: 7.1, director: "Sunil Mehra", minutes: 96 },
  { title: "Iron Bridge", year: 2016, genres: ["action"], rating: 6.2, director: "Tara Joshi", minutes: 150 },
  { title: "Salt and Rain", year: 2018, genres: ["drama"], rating: 8.7, director: "Leela Rao", minutes: 155 },
  { title: "Fast Lane", year: 2019, genres: ["action", "crime"], rating: 6.9, director: "Tara Joshi", minutes: 112 },
  { title: "Quiet Hours", year: 2020, genres: ["drama", "thriller"], rating: 8.0, director: "Omar Dutt", minutes: 124 },
  { title: "Lantern Fair", year: 2022, genres: ["family"], rating: 7.6, director: "Sunil Mehra", minutes: 104 },
  { title: "Zero Hour", year: 2023, genres: ["action", "thriller"], rating: 7.2, director: "Tara Joshi", minutes: 130 }
]);`,
  },
  staff: {
    note: "staff: { _id, name, dept, salary, skills: [text], address: { city, pin }, managerId (null if none) }.",
    seed: `db.staff.insertMany([
  { _id: 1, name: "Sara", dept: "Ops", salary: 52000, skills: ["excel", "sql"], address: { city: "Pune", pin: "411001" }, managerId: null },
  { _id: 2, name: "Tom", dept: "Ops", salary: 61000, skills: ["sql", "python"], address: { city: "Pune", pin: "411002" }, managerId: 1 },
  { _id: 3, name: "Uma", dept: "HR", salary: 45000, skills: ["recruiting"], address: { city: "Delhi", pin: "110001" }, managerId: null },
  { _id: 4, name: "Ved", dept: "HR", salary: 47000, skills: ["recruiting", "excel"], address: { city: "Delhi", pin: "110002" }, managerId: 3 },
  { _id: 5, name: "Wasim", dept: "Tech", salary: 90000, skills: ["js", "python", "sql"], address: { city: "Bengaluru", pin: "560001" }, managerId: null },
  { _id: 6, name: "Xena", dept: "Tech", salary: 82000, skills: ["js", "react"], address: { city: "Bengaluru", pin: "560002" }, managerId: 5 },
  { _id: 7, name: "Yash", dept: "Tech", salary: 76000, skills: ["python"], address: { city: "Pune", pin: "411003" }, managerId: 5 },
  { _id: 8, name: "Zoya", dept: "Sales", salary: 58000, skills: ["negotiation", "excel"], address: { city: "Mumbai", pin: "400001" }, managerId: null },
  { _id: 9, name: "Aman", dept: "Sales", salary: 54000, skills: ["negotiation"], address: { city: "Mumbai", pin: "400002" }, managerId: 8 },
  { _id: 10, name: "Bela", dept: "Tech", salary: 88000, skills: ["js", "sql", "react"], address: { city: "Delhi", pin: "110003" }, managerId: 5 }
]);`,
  },
  catalog: {
    note: "products: { sku, name, price, stock, tags: [text], specs: { colour, weightG } }.",
    seed: `db.products.insertMany([
  { sku: "PEN-1", name: "Gel Pen", price: 20, stock: 150, tags: ["school", "office"], specs: { colour: "blue", weightG: 12 } },
  { sku: "PEN-2", name: "Fountain Pen", price: 450, stock: 25, tags: ["office", "gift"], specs: { colour: "black", weightG: 30 } },
  { sku: "NB-1", name: "Notebook", price: 60, stock: 200, tags: ["school", "paper"], specs: { colour: "white", weightG: 250 } },
  { sku: "NB-2", name: "Diary", price: 220, stock: 40, tags: ["office", "paper", "gift"], specs: { colour: "red", weightG: 400 } },
  { sku: "BAG-1", name: "Backpack", price: 1450, stock: 18, tags: ["school", "travel"], specs: { colour: "green", weightG: 800 } },
  { sku: "BAG-2", name: "Duffel", price: 2100, stock: 6, tags: ["travel"], specs: { colour: "black", weightG: 1200 } },
  { sku: "LMP-1", name: "Desk Lamp", price: 899, stock: 12, tags: ["office", "home"], specs: { colour: "white", weightG: 650 } },
  { sku: "MUG-1", name: "Mug", price: 249, stock: 0, tags: ["home", "gift"], specs: { colour: "blue", weightG: 300 } },
  { sku: "BTL-1", name: "Bottle", price: 399, stock: 55, tags: ["travel", "school"], specs: { colour: "steel", weightG: 350 } },
  { sku: "CLK-1", name: "Wall Clock", price: 799, stock: 9, tags: ["home", "gift"], specs: { colour: "brown", weightG: 700 } }
]);`,
  },
  blog: {
    note: "posts: { _id, title, author, tags: [text], views, comments: [{ by, text, likes }] }.",
    seed: `db.posts.insertMany([
  { _id: 1, title: "Hello Mongo", author: "Asha", tags: ["intro", "db"], views: 120, comments: [{ by: "Ravi", text: "Nice", likes: 3 }, { by: "Meena", text: "Thanks", likes: 1 }] },
  { _id: 2, title: "Indexes in Practice", author: "Ravi", tags: ["db", "performance"], views: 300, comments: [{ by: "Asha", text: "Great", likes: 7 }, { by: "Karan", text: "Helpful", likes: 4 }, { by: "Divya", text: "+1", likes: 0 }] },
  { _id: 3, title: "Joins without Joins", author: "Asha", tags: ["db", "design"], views: 210, comments: [] },
  { _id: 4, title: "Pagination Tricks", author: "Meena", tags: ["performance", "web"], views: 90, comments: [{ by: "Ravi", text: "Handy", likes: 2 }] },
  { _id: 5, title: "Schema Patterns", author: "Karan", tags: ["design"], views: 150, comments: [{ by: "Asha", text: "Love it", likes: 5 }, { by: "Ravi", text: "Useful", likes: 1 }] },
  { _id: 6, title: "Backups 101", author: "Divya", tags: ["ops", "db"], views: 60, comments: [] }
]);`,
  },
  logs: {
    note: "logs: { _id, level (info, warn or error), service (api, web, db or auth), ms }. 24 events.",
    seed: `for (let i = 1; i <= 24; i += 1) {
  db.logs.insertOne({
    _id: i,
    level: ["info", "warn", "error", "info", "error"][i % 5],
    service: ["api", "web", "db", "auth"][i % 4],
    ms: 10 + ((i * 37) % 190)
  });
}`,
  },
  library: {
    note: "authors: { _id, name }.  books: { _id, title, authorIds: [id] }.  loans: { bookId, member, days }.",
    seed: `db.authors.insertMany([
  { _id: 1, name: "Asha Rao" },
  { _id: 2, name: "Dev Nair" },
  { _id: 3, name: "Mira Shah" },
  { _id: 4, name: "Omar Khan" }
]);
db.books.insertMany([
  { _id: 1, title: "Rivers", authorIds: [1, 2] },
  { _id: 2, title: "Salt", authorIds: [2, 3] },
  { _id: 3, title: "Stones", authorIds: [3] },
  { _id: 4, title: "Dust", authorIds: [1, 2, 3] }
]);
db.loans.insertMany([
  { bookId: 1, member: "Asha", days: 7 },
  { bookId: 1, member: "Ravi", days: 14 },
  { bookId: 2, member: "Asha", days: 3 },
  { bookId: 4, member: "Meena", days: 21 },
  { bookId: 4, member: "Ravi", days: 5 },
  { bookId: 3, member: "Karan", days: 10 }
]);`,
  },
};
