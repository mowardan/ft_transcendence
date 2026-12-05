'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Op } = require('sequelize');
const db = require('../models');
const { File, shared, sequelize } = db;

const uploadDirectory = path.resolve(__dirname, '../uploads');

let isRunning = false;

function isPathInsideDirectory(resolvedPath, dirPath) {
    const dirWithSeparator = dirPath + path.sep;
    return resolvedPath === dirPath || resolvedPath.startsWith(dirWithSeparator);
}

async function runExpiredFileCleanup() {
    if (isRunning) {
        console.warn('fileCleanupService: cleanup already running, skipping this execution');
        return { processed: 0, removed: 0, errors: [] };
    }

    isRunning = true;
    const results = { processed: 0, removed: 0, errors: [] };

    try {
        const now = new Date();
        const expiredFiles = await File.findAll({
            where: {
                expires_at: {
                    [Op.not]: null,
                    [Op.lte]: now
                }
            },
            attributes: ['id', 'filename', 'storage_path']
        });

        for (const file of expiredFiles) {
            results.processed++;
            try {
                // Step 1: Resolve the realpath of the uploads directory.
                // If this fails, we cannot safely validate any file path,
                // so we abort cleanup for this file and preserve its DB records.
                let realUploadDir;
                try {
                    realUploadDir = await fs.promises.realpath(uploadDirectory);
                } catch (realpathDirErr) {
                    throw new Error(
                        `Cannot resolve uploads directory: ${realpathDirErr.message}`
                    );
                }

                // Step 2: Reject relative storage paths. Only absolute paths
                // are allowed so cleanup never operates on an unintended file.
                if (!path.isAbsolute(file.storage_path)) {
                    throw new Error(
                        `storage_path "${file.storage_path}" is not an absolute path`
                    );
                }

                // Step 3: Lexically validate the intended storage path.
                // path.resolve normalizes the path without touching the filesystem.
                const lexicalStoragePath = path.resolve(file.storage_path);
                if (!isPathInsideDirectory(lexicalStoragePath, uploadDirectory)) {
                    throw new Error(
                        `storage_path "${file.storage_path}" resolves outside the uploads directory`
                    );
                }

                // Step 3: If the file exists, resolve its real path and validate it too.
                let realStoragePath;
                try {
                    realStoragePath = await fs.promises.realpath(file.storage_path);
                } catch (realpathErr) {
                    if (realpathErr.code !== 'ENOENT') {
                        throw realpathErr;
                    }
                    // File is missing from disk. Lexical validation already passed,
                    // so it is safe to proceed to database cleanup.
                    realStoragePath = null;
                }

                if (realStoragePath !== null) {
                    // File exists: validate that its actual resolved location
                    // (after following symlinks) is inside the uploads directory.
                    if (!isPathInsideDirectory(realStoragePath, realUploadDir)) {
                        throw new Error(
                            `Resolved storage_path "${realStoragePath}" is outside the uploads directory`
                        );
                    }

                    // Step 4: Unlink the disk file.
                    try {
                        await fs.promises.unlink(file.storage_path);
                    } catch (unlinkErr) {
                        if (unlinkErr.code !== 'ENOENT') {
                            throw new Error(`Failed to unlink disk file: ${unlinkErr.message}`);
                        }
                        // ENOENT: file disappeared between realpath and unlink.
                        // Proceed to database cleanup.
                    }
                }

                // Step 5: Disk file reclaimed (or already missing and lexical path validated).
                // Delete Shared records first because Shared.file_id has no ON DELETE CASCADE,
                // then delete the File row. Both deletions run inside a Sequelize
                // transaction so they are atomic: either both succeed or neither does.
                await sequelize.transaction(async (t) => {
                    await shared.destroy({ where: { file_id: file.id }, transaction: t });
                    await file.destroy({ transaction: t });
                });
                results.removed++;
            } catch (err) {
                console.error(
                    `fileCleanupService: failed to cleanup expired file id=${file.id}: ${err.message}`
                );
                results.errors.push({ fileId: file.id, message: err.message });
            }
        }
    } catch (err) {
        console.error(`fileCleanupService: cleanup query failed: ${err.message}`);
        results.errors.push({ fileId: null, message: err.message });
    } finally {
        isRunning = false;
    }

    return results;
}

module.exports = { runExpiredFileCleanup };
