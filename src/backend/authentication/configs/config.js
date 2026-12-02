
const { getSecret } = require('../services/vaultClient')

require('dotenv').config({
    quiet: true
});

async function getDatabasePass() {
    const dbPass = await getSecret("database");
    console.log(dbPass);
}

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
