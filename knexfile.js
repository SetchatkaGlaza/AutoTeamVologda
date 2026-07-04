// knexfile.js
const { knexConfig } = require('./src/config/db');

module.exports = {
  development: knexConfig,
  production: knexConfig,
  test: knexConfig,
};