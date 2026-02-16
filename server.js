// server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const { initDb, pool } = require('./db');
const { register, login, verifyToken } = require('./auth');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*", // ← в продакшене укажи свой домен!
    methods: ["GET", "POST"]
  }
});

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Инициализация БД
initDb().catch(console.error);

// HTTP-роуты для аутентификации
app.post('/api/register', async (req, res) => {
  try {
    await register(req.body.username, req.body.password);
    res.status(201).json({ message: 'Успешная регистрация' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const token = await login(req.body.username, req.body.password);
    res.json({ token });
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

// WebSocket-аутентификация
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('no token'));
  try {
    const decoded = verifyToken(token);
    socket.userId = decoded.userId;
    socket.username = decoded.username;
    next();
  } catch (e) {
    next(new Error('invalid token'));
  }
});

io.on('connection', async (socket) => {
  console.log(`✅ Пользователь ${socket.username} подключился`);

  // Загружаем последние 100 сообщений
  const msgRes = await pool.query(`
    SELECT u.username, m.text, m.created_at 
    FROM messages m
    JOIN users u ON m.user_id = u.id
    ORDER BY m.created_at DESC
    LIMIT 100
  `);
  socket.emit('init messages', msgRes.rows.reverse());

  // Отправка сообщения
  socket.on('chat message', async (text) => {
    if (typeof text !== 'string' || !text.trim()) return;
    await pool.query(
      'INSERT INTO messages(user_id, text) VALUES($1, $2)',
      [socket.userId, text.trim()]
    );
    io.emit('chat message', {
      username: socket.username,
      text: text.trim(),
      timestamp: new Date().toISOString()
    });
  });

  socket.on('disconnect', () => {
    console.log(`🔌 ${socket.username} отключился`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на порту ${PORT}`);
});