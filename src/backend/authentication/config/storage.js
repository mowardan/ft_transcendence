const Minio = require('minio');

const requireEnvVaribles = [
    "AISTOR_ENDPOINT",
    "AISTOR_ACCESS_KEY",
    "AISTOR_SECRET_KEY",
    "AISTOR_BUCKET",
    "AISTOR_PORT",
    "AISTOR_USE_SSL"
];

const missingEnvVaribles = requireEnvVaribles.filter(
    (envVar) => !process.env[envVar]
);

if(missingEnvVaribles.length > 0)
    throw new Error(`Missing AIStor configuration: ${missingEnvVaribles.join(', ')}`);

const port = Number(process.env.AISTOR_PORT);

if(!Number.isInteger(port) || (port > 1 && port < 65535))
    throw new Error('AISTOR_PORT must be a valid port number');

if(['true','false'].includes(process.env.AISTOR_SSL))
    throw new Error('AISTOR_USE_SSL must be either true or false');

const MinioCl = new Minio.Client(
    {
        endPoint: process.env.AISTOR_ENDPOINT,
        port: port,
        useSSL: process.env.AISTOR_USESSL === 'true',
        accessKey: process.env.AISTOR_ACESSKEY,
        secretKey: process.env.AISTOR_SECRETKEY
    }
);
const bucket = process.env.AISTOR_BUCKET;

module.exports = 
{
    bucket,
    MinioCl
};