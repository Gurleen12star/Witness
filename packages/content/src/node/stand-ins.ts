/**
 * The stand-ins the Node intermediate tasks give the student: a database driver and the helpers
 * that a real server gets from `bcrypt` and `jsonwebtoken`. They have the shape of the real ones,
 * but they are only for practice, and say so.
 */

export const DB_JS = `// A stand-in for a database driver, with the same shape as a real one: every call
// returns a promise, because a real database takes time, and every call can fail.
// Read it and use it, but don't change it.
const students = [
  { id: 1, name: "Asha", marks: 78 },
  { id: 2, name: "Ravi", marks: 91 },
  { id: 3, name: "Meena", marks: 64 },
];
let nextId = 4;

const later = () => new Promise((resolve) => setTimeout(resolve, 5));

module.exports = {
  // Every student, as a new array.
  async all() {
    await later();
    return students.map((student) => ({ ...student }));
  },

  // One student, or null when there is none. Asking for id 13 fails, as a lost connection would.
  async get(id) {
    await later();
    if (id === 13) throw new Error("connection lost");
    const found = students.find((student) => student.id === id);
    return found ? { ...found } : null;
  },

  // Saves a student and gives it back, with its new id. A name of "boom" fails.
  async insert(data) {
    await later();
    if (data.name === "boom") throw new Error("disk full");
    const student = { id: nextId++, name: data.name, marks: data.marks };
    students.push(student);
    return { ...student };
  },

  // Removes a student. Gives true if there was one, false if not.
  async remove(id) {
    await later();
    const at = students.findIndex((student) => student.id === id);
    if (at === -1) return false;
    students.splice(at, 1);
    return true;
  },
};
`;

export const AUTH_JS = `// A stand-in for the packages a real server uses: bcrypt to hash passwords, and
// jsonwebtoken to make tokens. It has the same shape, but it is NOT secure.
// Use it here to practise, never in a real app. Read it, but don't change it.

function hashPassword(password) {
  return "hash:" + password.split("").reverse().join("");
}

function checkPassword(password, hash) {
  return hashPassword(password) === hash;
}

// A token is just the payload written down. A real one is signed, so nobody can invent it.
function makeToken(payload) {
  return "token." + encodeURIComponent(JSON.stringify(payload));
}

// Gives back the payload, or null when the token is missing or no good.
function readToken(token) {
  if (typeof token !== "string" || !token.startsWith("token.")) return null;
  try {
    return JSON.parse(decodeURIComponent(token.slice(6)));
  } catch {
    return null;
  }
}

module.exports = { hashPassword, checkPassword, makeToken, readToken };
`;

export const DATABASE_JS = `// A stand-in for a SQL database. It understands just one question:
//   SELECT * FROM students WHERE name = ...
// Write the value as a ? and pass it in the list, as a real driver would. If you join the value
// into the text instead, it is read as part of the question, just as a real database would read it.
// Read it, but don't change it.
const students = [
  { id: 1, name: "Asha", marks: 78 },
  { id: 2, name: "Ravi", marks: 91 },
  { id: 3, name: "Meena", marks: 64 },
];

const copy = (rows) => rows.map((row) => ({ ...row }));

function query(sql, params = []) {
  if (sql === "SELECT * FROM students WHERE name = ?") {
    return Promise.resolve(copy(students.filter((student) => student.name === params[0])));
  }
  const literal = /^SELECT \\* FROM students WHERE name = '([\\s\\S]*)'$/.exec(sql);
  if (literal) {
    // A quote inside the text ends it early, so what follows is read as part of the question.
    // That is how \`x' OR '1'='1\` becomes "every row".
    if (literal[1].includes("'")) return Promise.resolve(copy(students));
    return Promise.resolve(copy(students.filter((student) => student.name === literal[1])));
  }
  return Promise.reject(
    new Error("This stand-in only understands: SELECT * FROM students WHERE name = ?"),
  );
}

module.exports = { query };
`;

export const STORE_JS = `// A stand-in for a database where every question costs one "read", and the reads are counted.
// Read it and use it, but don't change it.
const classes = [
  { id: 1, name: "Class 9A" },
  { id: 2, name: "Class 9B" },
  { id: 3, name: "Class 10A" },
  { id: 4, name: "Class 11" },
];
const students = [
  { id: 1, classId: 1, name: "Asha" },
  { id: 2, classId: 1, name: "Ravi" },
  { id: 3, classId: 2, name: "Meena" },
  { id: 4, classId: 3, name: "Kabir" },
  { id: 5, classId: 3, name: "Ananya" },
];
let nextId = 6;
let reads = 0;

const later = () => new Promise((resolve) => setTimeout(resolve, 5));
const copy = (rows) => rows.map((row) => ({ ...row }));

module.exports = {
  // Every class. One read.
  async classes() {
    reads += 1;
    await later();
    return copy(classes);
  },

  // Every student. One read.
  async allStudents() {
    reads += 1;
    await later();
    return copy(students);
  },

  // The students of one class. One read.
  async studentsIn(classId) {
    reads += 1;
    await later();
    return copy(students.filter((student) => student.classId === classId));
  },

  // The students of all the classes in the list, together. One read, however long the list.
  async studentsInClasses(classIds) {
    reads += 1;
    await later();
    return copy(students.filter((student) => classIds.includes(student.classId)));
  },

  // Saves a student in class 1, and gives it back. Writing is not counted as a read.
  async addStudent(data) {
    await later();
    const student = { id: nextId++, classId: 1, name: data.name };
    students.push(student);
    return { ...student };
  },

  // How many reads there have been so far.
  reads() {
    return reads;
  },
};
`;

export const SALES_JS = `// A stand-in for a slow report: working it out takes a moment, and the working-outs are counted.
// Read it and use it, but don't change it.
const sales = [
  { item: "Tea", amount: 30 },
  { item: "Biscuits", amount: 20 },
];
let computes = 0;

const later = () => new Promise((resolve) => setTimeout(resolve, 5));

module.exports = {
  // Works out the report from every sale. Slow, so avoid doing it when you do not need to.
  async report() {
    computes += 1;
    await later();
    return {
      total: sales.reduce((sum, sale) => sum + sale.amount, 0),
      count: sales.length,
    };
  },

  // Saves a sale and gives it back.
  async add(sale) {
    await later();
    sales.push({ item: sale.item, amount: sale.amount });
    return { item: sale.item, amount: sale.amount };
  },

  // How many times the report has been worked out.
  computes() {
    return computes;
  },
};
`;
