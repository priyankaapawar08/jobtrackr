const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Validate req[source] against a Joi schema.
 * On success the cleaned value replaces req[source] (unknown keys stripped).
 */
const validate = (schema, source = 'body') => (req, _res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
    return next(new AppError('Validation failed', 400, details));
  }
  // req.query is a getter in newer Express versions, so copy instead of reassigning.
  if (source === 'query') {
    req.validatedQuery = value;
  } else {
    req[source] = value;
  }
  next();
};

// Reject malformed ObjectIds before they reach Mongoose.
const validateObjectId = (param = 'id') => (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return next(new AppError('Invalid id', 400));
  }
  next();
};

module.exports = { validate, validateObjectId };
