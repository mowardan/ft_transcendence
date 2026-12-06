require('dotenv').config({
    quiet: true
});

const db = require('../models');

const sequelize = db.sequelize;

const { Umzug, SequelizeStorage } = require("umzug");


const ConnectToDB = async () => {
    await sequelize.authenticate();
    console.log('Database connected');
}

const migratorConfig = new Umzug({
    migrations: {
        glob: `${__dirname}/../migrations/*.js`
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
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
