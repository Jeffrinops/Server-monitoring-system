// routes/application.routes.js
const { Router } = require('express');
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validator');
const controller = require('../controllers/application.controller');

const router = Router();

const createRules = [
  body('name').trim().notEmpty().withMessage('Application name is required'),
  body('url')
    .trim()
    .notEmpty()
    .withMessage('Application URL is required')
    .isURL()
    .withMessage('Invalid URL format'),
  body('description').optional().trim(),
  body('server_id').optional().isInt().withMessage('server_id must be an integer'),
  body('is_monitored').optional().isBoolean().withMessage('is_monitored must be a boolean'),
];

const updateRules = [
  param('id').isInt().withMessage('Application ID must be an integer'),
  body('name').optional().trim().notEmpty().withMessage('Application name cannot be empty'),
  body('url').optional().trim().isURL().withMessage('Invalid URL format'),
  body('description').optional().trim(),
  body('server_id').optional().isInt().withMessage('server_id must be an integer'),
  body('is_monitored').optional().isBoolean().withMessage('is_monitored must be a boolean'),
  body('current_status')
    .optional()
    .isIn(['UP', 'DOWN', 'UNKNOWN'])
    .withMessage('current_status must be UP, DOWN, or UNKNOWN'),
];

const idRule = [param('id').isInt().withMessage('Application ID must be an integer')];

router.get('/',                          controller.getAll);
router.get('/:id',    validate(idRule),  controller.getById);
router.post('/',      validate(createRules), controller.create);
router.put('/:id',    validate(updateRules), controller.update);
router.delete('/:id', validate(idRule),  controller.remove);

module.exports = router;
