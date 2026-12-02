const path = require('node:path');
const {getSecret} = require("../services/vaultClient");
require('dotenv').config({
    quiet: true
});
  async  function  database()
  {
    const result  = await getSecret("database");
    console.log(result); 
  }
<<<<<<< HEAD
  database();
=======
>>>>>>> feature/authorization
const dbConfig = {
    username : process.env.POSTGRES_USER,
    password : getDatabasePass(),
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
