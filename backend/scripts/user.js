import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { pool } from '../src/db.js';
import { loginSchema } from '../src/utils/validators.js';
const { EMAIL, DISPLAY_NAME, USER_PASSWORD, ROLE = 'coach' } = process.env;
if (
  !DISPLAY_NAME ||
  DISPLAY_NAME.length > 120 ||
  !USER_PASSWORD ||
  USER_PASSWORD.length < 12 ||
  Buffer.byteLength(USER_PASSWORD) > 72 ||
  loginSchema.validate({ email: EMAIL, password: USER_PASSWORD }).error
)
  throw Error(
    'Supply EMAIL, DISPLAY_NAME and USER_PASSWORD (12 characters minimum, 72 bytes maximum)',
  );
try {
  const [[role]] = await pool.query('SELECT id FROM roles WHERE name=?', [
    ROLE,
  ]);
  if (!role) throw Error('Unknown role');
  await pool.query(
    'INSERT INTO users(id,email,password_hash,full_name,role_id) VALUES(?,?,?,?,?)',
    [
      randomInt(1, 2147483647),
      EMAIL,
      await bcrypt.hash(USER_PASSWORD, 12),
      DISPLAY_NAME,
      role.id,
    ],
  );
  console.log('User created');
} catch {
  console.error(
    'Could not create account. Check role, email uniqueness and DB grants.',
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
