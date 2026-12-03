const mysql = require('mysql2/promise');
const mysqlOptions = require('./mysql-options');

const options = {
  ...mysqlOptions(),
  database: process.env.DB_NAME || 'gymflex_stripe',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  dateStrings: false
};
const pool = mysql.createPool(options);
module.exports = pool;
