const path = require('node:path');

const Sequelize = require('sequelize');


require('dotenv').config({
    quiet: true
});



const { Umzug, SequelizeStorage } = require("umzug");
const { logger } = require('../config/mailer');

const sequelize = new Sequelize(
    process.env.POSTGRES_DB,
    process.env.POSTGRES_USER,
    process.env.POSTGRES_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: process.env.DB_DIALECT || 'postgres'
    }
);


const ConnectToDB = async () => {
	await sequelize.authenticate();
}

const migratorConfig = new Umzug({
    migrations: {
        glob: `${__dirname}/../migrations/*.js`
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined
});


const runMigrations = async () => {
    await sequelize.authenticate();

    const migrations = await migratorConfig.up();

    console.log("Migrations up to date", {
        file: migrations.map((mig) => mig.name),
    });
}

const undoMigrations = async () => {
    await sequelize.authenticate();

    const migrations = await migratorConfig.down();
    console.log("Migrations reverted", {
        file: migrations.map((mig) => mig.name),
    });
}

module.exports = { runMigrations, undoMigrations, ConnectToDB, sequelize };
