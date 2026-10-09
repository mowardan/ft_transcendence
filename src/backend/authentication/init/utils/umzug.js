const path = require('node:path');

const Sequelize = require('sequelize');


require('dotenv').config({
    path: path.resolve(__dirname, '../.env'),
    quiet: true
});



const { Umzug, SequelizeStorage } = require("umzug");

const sequelize = new Sequelize(
    process.env.DB_DATABASE,
    process.env.DB_USERNAME,
    process.env.DB_PASSWORD,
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
        glob: `${__dirname}/../migrations/*.js`
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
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
