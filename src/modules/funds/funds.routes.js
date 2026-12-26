const express = require('express');
const verifyJWT = require('../../middlewares/verifyJWT');
const controller = require('./funds.controller');

const router = express.Router();

router.get('/', verifyJWT, controller.listFunds);

module.exports = router;
