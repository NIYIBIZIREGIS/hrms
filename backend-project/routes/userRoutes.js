const express = require('express');
const router = express.Router();
const { getUsers, getUser, approveUser, suspendUser, deleteUser, getUnpermittedEmployees, permitEmployee } = require('../controllers/userController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.use(isAuthenticated, isAdmin);

router.get('/', getUsers);
router.get('/unpermitted', getUnpermittedEmployees);
router.get('/:id', getUser);
router.post('/:id/approve', approveUser);
router.post('/:id/suspend', suspendUser);
router.post('/:employeeId/permit', permitEmployee);
router.delete('/:id', deleteUser);

module.exports = router;
