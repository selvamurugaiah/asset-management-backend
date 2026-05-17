function errorHandler(err, req, res, next) {
  console.error('[error]', err.message);
  if (err.stack) console.error(err.stack);
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  res.status(status).json({ error: err.message || 'Server error' });
}

module.exports = errorHandler;
