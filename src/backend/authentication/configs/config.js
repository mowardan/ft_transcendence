const path = require('node:path');

require('dotenv').config({
    quiet: true
});

const dbConfig = {
    username : process.env.POSTGRES_USER,
    password : process.env.POSTGRES_PASSWORD,
    database : process.env.POSTGRES_DB,
    host : process.env.DB_HOST,
    dialect : process.env.DB_DIALECT || 'postgres',
    port : process.env.DB_PORT,
    logging: false
};

module.exports = {
    development: dbConfig,
    test: dbConfig,
};