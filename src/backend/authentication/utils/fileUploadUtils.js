const { TextDecoder } = require('node:util');
const fs = require('fs');

async function isUtf8TextFile(filePath) {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    for await (const chunk of fs.createReadStream(filePath)) {
        if (chunk.includes(0)) return false;
        try {
            decoder.decode(chunk, { stream: true });
        } catch {
            return false;
        }
    }

    try {
        decoder.decode();
        return true;
    } catch {
        return false;
    }
}

module.exports = isUtf8TextFile;