require('dotenv').config({ quiet: true });
const { createApp } = require('./app');
const auth = require('./auth');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp();
auth.ensurePassword(); // пароль для админки есть всегда (см. src/auth.js)

app.listen(PORT, HOST, () => {
  const base = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;
  console.log(`ATV: сайт запущен → ${base}`);
  const src = { owner: 'пароль владельца (data/auth.json)', env: 'ADMIN_PASSWORD из .env', auto: `файл ${auth.PLAIN_FILE}` }[auth.source()];
  console.log(`ATV: вход в админку → ${base}/vhod  · действует: ${src}`);
});
