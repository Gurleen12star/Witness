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
