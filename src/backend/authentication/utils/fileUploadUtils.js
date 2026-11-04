const { TextDecoder } = require('node:util');
const fs = require('fs');

async function isUtf8TextFile(filePath) {
    const bytes = await fs.promises.readFile(filePath);
    try {
        const decoder = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        return !bytes.includes(0);
    } catch {
        return false;
    }
}

module.exports = isUtf8TextFile;