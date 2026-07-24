// ============================================
// MARJIN - Database (sql.js)
// ============================================
const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const DB_PATH = path.resolve(__dirname, "..", process.env.DB_PATH || "./db/marjin.db");
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

let _db = null;

function save() {
  if (!_db) return;
  try {
    const data = _db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch(e) { /* ignore */ }
}

// Save on exit
process.on("exit", save);
process.on("SIGINT",  () => { save(); process.exit(0); });
process.on("SIGTERM", () => { save(); process.exit(0); });

async function initDB() {
  if (_db) return _db;
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    _db = new SQL.Database(fs.readFileSync(DB_PATH));
    console.log("[DB] Loaded:", DB_PATH);
  } else {
    _db = new SQL.Database();
    console.log("[DB] Created:", DB_PATH);
  }
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  _db.run(schema);
  save(); // persist after schema
  // Auto-save every 5s
  setInterval(save, 5000).unref();
  return _db;
}

function run(sql, params = []) {
  _db.run(sql, params);
  save(); // persist immediately on every write
}

function get(sql, params = []) {
  const stmt = _db.prepare(sql);
  stmt.bind(params);
  const found = stmt.step();
  const row = found ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

function all(sql, params = []) {
  const stmt = _db.prepare(sql);
  const rows = [];
  stmt.bind(params);
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function exec(sql) { _db.run(sql); save(); }
function persistDB() { save(); }

module.exports = { initDB, run, get, all, exec, persistDB };
