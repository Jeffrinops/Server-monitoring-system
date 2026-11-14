// routes/monitoring.routes.js
const { Router } = require('express');
const controller = require('../controllers/monitoring.controller');

const router = Router();

router.get('/cpu/:serverIp',             controller.getCpu);
router.get('/memory/:serverIp',          controller.getMemory);
router.get('/disk/:serverIp',            controller.getDisk);
router.get('/server-status/:serverIp',   controller.getServerStatus);
router.get('/app-status/:appId',         controller.getAppStatus);
router.get('/app-response/:appId',       controller.getAppResponse);
router.get('/overview',                  controller.getOverview);

module.exports = router;
