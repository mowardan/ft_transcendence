require('dotenv').config({
    quiet: true
});


const { getSecret } = require('../services/vaultClient');

async function getDatabasePass() {
    const dbPass = await getSecret("database");
    return `"${dbPass.POSTGRES_PASSWORD}"`;
}

const dbConfig = {
    username : process.env.POSTGRES_USER,
    password : `${getDatabasePass()}`,
    database : process.env.POSTGRES_DB,
    host : process.env.DB_HOST,
    dialect : process.env.DB_DIALECT || 'postgres',
    port : process.env.DB_PORT,
};

module.exports = {
    development: dbConfig,
    test: dbConfig,
};
