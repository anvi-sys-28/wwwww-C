function authenticate(req, res, next) {
  const configuredApiKey = process.env.API_KEY;

  // In development, if no API_KEY is set in environment, allow requests
  if (!configuredApiKey) {
    return next();
  }

  const providedKey = req.headers['x-api-key'] || req.query.apiKey;

  if (!providedKey || providedKey !== configuredApiKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid or missing API key'
    });
  }

  next();
}

module.exports = { authenticate };
