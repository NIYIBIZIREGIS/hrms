const express = require('express');
const router = express.Router();
const { register, login, logout, getMe, getProfile, updateProfile, getSecurityQuestions } = require('../controllers/authController');
const { validateUserRegistration, validateLogin } = require('../utils/validators');
const { isAuthenticated } = require('../middleware/auth');

router.post('/register', validateUserRegistration, register);
router.post('/login', validateLogin, login);
router.post('/logout', isAuthenticated, logout);
router.get('/me', isAuthenticated, getMe);
router.get('/profile', isAuthenticated, getProfile);
router.put('/profile', isAuthenticated, updateProfile);
router.get('/security-questions', getSecurityQuestions);

module.exports = router;
