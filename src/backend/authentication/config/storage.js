const Minio = require('minio');

const requiredEnvironmentVariables = [
    'AISTOR_ENDPOINT',
    'AISTOR_ACCESS_KEY',
    'AISTOR_SECRET_KEY',
    'AISTOR_BUCKET',
    'AISTOR_PORT',
    'AISTOR_USE_SSL',
];

const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
    (name) => !process.env[name]
);

if (missingEnvironmentVariables.length > 0) {
    throw new Error(
        `Missing AIStor configuration: ${missingEnvironmentVariables.join(', ')}`
    );
}

const port = Number(process.env.AISTOR_PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('AISTOR_PORT must be a valid port number');
}

if (!['true', 'false'].includes(process.env.AISTOR_USE_SSL)) {
    throw new Error('AISTOR_USE_SSL must be either true or false');
}

const client = new Minio.Client({
    endPoint: process.env.AISTOR_ENDPOINT,
    port: port,
    useSSL: process.env.AISTOR_USE_SSL === 'true',
    accessKey: process.env.AISTOR_ACCESS_KEY,
    secretKey: process.env.AISTOR_SECRET_KEY,
});

module.exports = {
    client,
    bucket: process.env.AISTOR_BUCKET,
};
