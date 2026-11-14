// routes/server.routes.js
const { Router } = require('express');
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validator');
const controller = require('../controllers/server.controller');

const router = Router();

// Validation rules
const createRules = [
  body('name').trim().notEmpty().withMessage('Server name is required'),
  body('ip_address')
    .trim()
    .notEmpty()
    .withMessage('IP address is required')
    .matches(/^[\d.:a-fA-F]+$/)
    .withMessage('Invalid IP address format'),
  body('description').optional().trim(),
  body('prometheus_instance').optional().trim(),
];

const updateRules = [
  param('id').isInt().withMessage('Server ID must be an integer'),
  body('name').optional().trim().notEmpty().withMessage('Server name cannot be empty'),
  body('ip_address')
    .optional()
    .trim()
    .matches(/^[\d.:a-fA-F]+$/)
    .withMessage('Invalid IP address format'),
  body('description').optional().trim(),
  body('is_active').optional().isBoolean().withMessage('is_active must be a boolean'),
  body('prometheus_instance').optional().trim(),
];

const idRule = [param('id').isInt().withMessage('Server ID must be an integer')];

router.get('/',                          controller.getAll);
router.get('/:id',    validate(idRule),  controller.getById);
router.post('/',      validate(createRules), controller.create);
router.put('/:id',    validate(updateRules), controller.update);
router.delete('/:id', validate(idRule),  controller.remove);

module.exports = router;
