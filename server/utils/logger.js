/**
 * logger.js — Winston Logger Configuration
 * Logs info, warn, error to console and rotating log files.
 */
const { createLogger, format, transports } = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logger = createLogger({
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),
    format.json()
  ),
  transports: [
    // Console: colored, simple format
    new transports.Console({
      format: format.combine(
        format.colorize(),
        format.printf(({ timestamp, level, message }) => `[${timestamp}] ${level}: ${message}`)
      ),
    }),
    // Error log file
    new transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' }),
    // Combined log file
    new transports.File({ filename: path.join(logsDir, 'combined.log') }),
  ],
});

module.exports = { logger };
