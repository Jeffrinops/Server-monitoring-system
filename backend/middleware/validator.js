// middleware/validator.js
// Reusable validation middleware using express-validator.

const { validationResult } = require('express-validator');

/**
 * Runs the given validation chain and returns 400 with errors if any fail.
 * Usage:  router.post('/', validate([ body('name').notEmpty() ]), controller.create)
 */
function validate(validations) {
  return async (req, res, next) => {
    // Run all validations
    await Promise.all(validations.map((v) => v.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) return next();

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  };
}

module.exports = { validate };
