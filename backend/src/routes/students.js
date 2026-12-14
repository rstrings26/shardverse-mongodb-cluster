const express = require('express');
const c = require('../controllers/students');

const router = express.Router();
router.get('/', c.list);
router.get('/:studentId', c.getOne);
router.post('/', c.create);
router.put('/:studentId', c.update);
router.delete('/:studentId', c.remove);

module.exports = router;
