import 'dotenv/config';
import mysql from 'mysql2/promise';

export const demo = process.env.CRICIFY_MODE === 'demo';
if (demo && process.env.NODE_ENV === 'production')
  throw Error('Demo is local only');
function mysqlPool() {
  for (const key of ['DB_USER', 'DB_PASSWORD', 'DB_NAME'])
    if (!process.env[key]) throw Error('Missing ' + key);
  return mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    decimalNumbers: true,
    dateStrings: true,
    queueLimit: 100,
  });
}
async function localPool() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  return {
    exec: (sql) => db.exec(sql),
    async query(sql, args = []) {
      const stmt = db.prepare(sql);
      return [stmt.columns().length ? stmt.all(...args) : stmt.run(...args)];
    },
    async getConnection() {
      return this;
    },
    async beginTransaction() {
      db.exec('BEGIN');
    },
    async commit() {
      db.exec('COMMIT');
    },
    async rollback() {
      db.exec('ROLLBACK');
    },
    release() {},
    async end() {
      db.close();
    },
  };
}
export const pool = demo ? await localPool() : mysqlPool();
