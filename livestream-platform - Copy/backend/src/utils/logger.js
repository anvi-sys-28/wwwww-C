function formatMessage(level, msg, extra) {
  const ts = new Date().toISOString();
  const extraStr = extra ? ` ${typeof extra === 'object' ? JSON.stringify(extra) : extra}` : '';
  return `[${ts}] [${level.toUpperCase()}] ${msg}${extraStr}`;
}

const logger = {
  info: (msg, extra) => console.log(formatMessage('INFO', msg, extra)),
  warn: (msg, extra) => console.warn(formatMessage('WARN', msg, extra)),
  error: (msg, extra) => console.error(formatMessage('ERROR', msg, extra)),
  debug: (msg, extra) => {
    if (process.env.DEBUG === 'true' || process.env.NODE_ENV === 'development') {
      console.log(formatMessage('DEBUG', msg, extra));
    }
  }
};

module.exports = logger;
