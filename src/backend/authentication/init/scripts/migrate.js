const { runMigrations, sequelize } = require('../utils/umzug');


async function main() {
    try {
        await 
        await runMigrations();
        console.log('Database migrations completed successfully');
    } catch (error) {
        console.error('Database migrations failed:', error);
        process.exitCode = 1;
    } finally {
        sequelize.close();
    }
}

main();