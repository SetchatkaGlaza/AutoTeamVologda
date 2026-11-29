require('dotenv').config({ quiet: true });
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

createApp().listen(PORT, HOST, () => {
  console.log(`ATV: сайт запущен → http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!process.env.ADMIN_PASSWORD) {
    console.warn('ATV: ADMIN_PASSWORD не задан в .env — вход в админку отключён.');
  }
});
