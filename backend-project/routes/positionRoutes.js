const express = require('express');
const router = express.Router();
const { getPositions, getPosition, createPosition, updatePosition, deletePosition } = require('../controllers/positionController');
const { isAuthenticated, isAdmin, canModify } = require('../middleware/auth');
const { checkEmployeeStatus } = require('../middleware/rbac');
const { validatePosition } = require('../utils/validators');

router.use(isAuthenticated, checkEmployeeStatus);

router.get('/', getPositions);
router.get('/:id', getPosition);
router.post('/', canModify, validatePosition, createPosition);
router.put('/:id', canModify, validatePosition, updatePosition);
router.delete('/:id', isAdmin, deletePosition);

module.exports = router;
