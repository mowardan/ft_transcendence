'use strict';

/**
 * Validates an optional expires_at date-time value.
 *
 * @param {string|undefined|null} rawValue - The raw expires_at value from req.body.
 * @returns {{ valid: true, date: Date } | { valid: false, message: string }}
 */
function validateExpirationDate(rawValue) {
    // Missing, null, or empty means no expiration (backward compatible)
    if (rawValue === undefined || rawValue === null) {
        return { valid: true, date: null };
    }

    const value = String(rawValue).trim();
    if (value === '') {
        return { valid: true, date: null };
    }

    // ISO 8601 with explicit timezone (Z or ±HH:MM), capturing components for validation
    const isoWithTzRegex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/;
    const match = value.match(isoWithTzRegex);
    if (!match) {
        return { valid: false, message: 'expires_at must be a valid ISO 8601 date-time with explicit timezone (e.g., 2026-12-31T23:59:59Z).' };
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hours = parseInt(match[4], 10);
    const minutes = parseInt(match[5], 10);
    const seconds = parseInt(match[6], 10);

    if (month < 1 || month > 12) {
        return { valid: false, message: 'Invalid expires_at date.' };
    }
    if (
        offsetHours > 14 ||
        offsetMinutes > 59 ||
        (offsetHours === 14 && offsetMinutes !== 0)
     ) {
    return { valid: false, message: 'Invalid expires_at date.' };
    }

    const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day < 1 || day > daysInMonth[month - 1]) {
        return { valid: false, message: 'Invalid expires_at date.' };
    }

    // Validate timezone offset components
    const tz = match[8];
    if (tz !== 'Z') {
        const offsetSign = match[9];
        const offsetHours = parseInt(match[10], 10);
        const offsetMinutes = parseInt(match[11], 10);
        if (offsetSign !== '+' && offsetSign !== '-') {
            return { valid: false, message: 'Invalid expires_at date.' };
        }
        if (offsetHours < 0 || offsetHours > 23 || offsetMinutes < 0 || offsetMinutes > 59) {
            return { valid: false, message: 'Invalid expires_at date.' };
        }
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return { valid: false, message: 'Invalid expires_at date.' };
    }

    if (parsed <= new Date()) {
        return { valid: false, message: 'expires_at must be in the future.' };
    }

    return { valid: true, date: parsed };
}

module.exports = { validateExpirationDate };
