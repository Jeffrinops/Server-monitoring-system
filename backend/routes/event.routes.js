// routes/event.routes.js
const { Router } = require('express');
const { param } = require('express-validator');
const { validate } = require('../middleware/validator');
const controller = require('../controllers/event.controller');

const router = Router();

const idRule = [param('id').isInt().withMessage('Event ID must be an integer')];

router.get('/',                         controller.getAll);
router.get('/:id', validate(idRule),    controller.getById);

module.exports = router;
