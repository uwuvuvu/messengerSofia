// public/script.js

let currentUsername = null;
let chatSocket = null;

async function auth(action, username, password) {
  const res = await fetch(`/api/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

function connectSocket(token) {
  chatSocket = io({ auth: { token } });

  chatSocket.on('init messages', (msgs) => {
    const chat = document.getElementById('chat');
    chat.innerHTML = '';
    msgs.forEach(renderMessage);
  });

  chatSocket.on('chat message', renderMessage);
}
const myUsername = prompt("Введите ваше имя:");
if (!myUsername || myUsername.trim() === '') {
  alert("Имя обязательно!");
  location.reload();
}

const socket = io();
socket.emit('set username', myUsername.trim());

// Отправка по кнопке
document.getElementById('sendBtn').onclick = () => {
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (text) {
    socket.emit('chat message', text);
    input.value = '';
  }
};

// Отправка по Enter
document.getElementById('myForm').addEventListener('submit', function(event) {
    event.preventDefault(); // предотвращает перезагрузку страницы
    // Ваш код обработки здесь
    console.log('Кнопка "нажата" через Enter!');
});

// Функция отображения сообщения
function renderMessage(msg) {
  if (typeof msg !== 'object' || !msg) return;

  const { username, text, timestamp } = msg;

  // Определяем, своё ли сообщение
  const isOwn = (username === myUsername);

  const timeStr = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—';

  const el = document.createElement('div');
  el.className = `message ${isOwn ? 'own' : 'other'}`;

  el.innerHTML = `
    <div class="msgHeader">
      <span class="username">${escapeHtml(username)}</span>
      <span class="time">${timeStr}</span>
    </div>
    <div class="msgText">${escapeHtml(text)}</div>
  `;

  document.getElementById('chat').appendChild(el);
  el.scrollIntoView({ behavior: 'smooth' });
}

function escapeHtml(unsafe) {
  if (typeof unsafe !== 'string') return '';
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Загрузка истории
socket.on('init messages', (msgs) => {
  const chat = document.getElementById('chat');
  chat.innerHTML = '';
  msgs.forEach(renderMessage);
});

// Новые сообщения
socket.on('chat message', renderMessage);