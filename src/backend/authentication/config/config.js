const path = require('node:path');

require('dotenv').config({
    path: path.resolve(__dirname, '../.env'),
    quiet: true
});

module.exports = {
    development: {
        username : process.env.POSTGRES_USER,
        password : process.env.POSTGRES_PASSWORD,
        database : process.env.POSTGRES_DB,
        host : process.env.DB_HOST,
        dialect : process.env.DB_DIALECT,
        port : process.env.DB_PORT,
    },
};