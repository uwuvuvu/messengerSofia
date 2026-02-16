// auth.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

async function register(username, password) {
  if (!username || !password || password.length < 6) {
    throw new Error('Неверные данные');
  }
  const hash = await bcrypt.hash(password, 12);
  await pool.query('INSERT INTO users(username, password_hash) VALUES($1, $2)', [username, hash]);
}

async function login(username, password) {
  const res = await pool.query('SELECT id, password_hash FROM users WHERE username = $1', [username]);
  if (res.rows.length === 0) throw new Error('Неверный логин/пароль');
  
  const user = res.rows[0];
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) throw new Error('Неверный логин/пароль');

  const token = jwt.sign({ userId: user.id, username }, JWT_SECRET, { expiresIn: '7d' });
  return token;
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { register, login, verifyToken };