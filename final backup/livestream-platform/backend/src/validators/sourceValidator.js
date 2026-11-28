const { SOURCE_TYPES, SOURCE_STATUS } = require('../config/constants');

function validateSource(body) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    return { isValid: false, errors: ['Body must be an object'] };
  }

  if (!body.name || typeof body.name !== 'string' || body.name.trim() === '') {
    errors.push('Name is required');
  }

  if (!body.websiteUrl || typeof body.websiteUrl !== 'string' || body.websiteUrl.trim() === '') {
    errors.push('websiteUrl is required');
  }

  if (body.sourceType && !Object.values(SOURCE_TYPES).includes(body.sourceType)) {
    errors.push(`sourceType must be one of: ${Object.values(SOURCE_TYPES).join(', ')}`);
  }

  if (body.status && !Object.values(SOURCE_STATUS).includes(body.status)) {
    errors.push(`status must be one of: ${Object.values(SOURCE_STATUS).join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = { validateSource };
