const path = require('node:path');

const Sequelize = require('sequelize');


require('dotenv').config({
    path: path.resolve(__dirname, '../.env')
});



const { Umzug, SequelizeStorage } = require("umzug");

const sequelize = new Sequelize(
    process.env.DB_USERNAME,
    process.env.DB_PASSWORD,
    process.env.DB_DATABASE,
    {
        host: process.env.DB_HOST,
        dialect: process.env.DB_DIALECT
    }
);

const ConnectToDB = async () => {
    try {
        await sequelize.authenticate();
        console.log("Database connection established successfully");
    }
    catch (error) {
        console.log("Unable to connect to the database:", error);
        return process.exit(1);
    }
}

const migratorConfig = new Umzug({
    migrations: {
        glob: "migrations/*.js"
    },
    storage: new SequelizeStorage({
        sequelize
    }),
    context: sequelize.getQueryInterface(),
    logger: console
});

const runMigrations = async () => {
    await sequelize.authenticate();
    const migrator = new Umzug(migratorConfig);

    const migrations = await migrator.up();
    console.log("Migrations up to date");
}

const undoMigrations = async () => {
    await sequelize.authenticate();
    const migrator = new Umzug(migratorConfig);

    const migrations = await migrator.down();
    console.log("Migrations reverted");
}

module.exports = { runMigrations, undoMigrations, ConnectToDB };
