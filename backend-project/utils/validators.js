const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const validateEmployee = [
  body('EmpFirstName')
    .trim()
    .isLength({ min: 3 })
    .withMessage('First name must be at least 3 characters')
    .matches(/^[A-Za-z]+$/)
    .withMessage('First name must contain only letters'),
  body('EmpLastName')
    .trim()
    .isLength({ min: 3 })
    .withMessage('Last name must be at least 3 characters')
    .matches(/^[A-Za-z]+$/)
    .withMessage('Last name must contain only letters'),
  body('EmpGender')
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be Male, Female, or Other'),
  body('EmpDateOfBirth')
    .isDate()
    .withMessage('Date of birth must be a valid date'),
  body('EmpEmail')
    .isEmail()
    .withMessage('Must be a valid email')
    .normalizeEmail(),
  body('EmpTelephone')
    .matches(/^07[8923]\d{7}$/)
    .withMessage('Telephone must be a valid Rwandan number (07XXXXXXXX)'),
  body('EmpAddress')
    .trim()
    .isLength({ min: 5 })
    .withMessage('Address must be at least 5 characters'),
  body('EmpHireDate')
    .isDate()
    .withMessage('Hire date must be a valid date'),
  body('EmpStatus')
    .optional()
    .isIn(['Active', 'On Leave', 'On Mission', 'Left', 'Deceased', 'Blacklisted'])
    .withMessage('Invalid employee status'),
  handleValidationErrors
];

const validateDepartment = [
  body('DepartName')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Department name must be at least 2 characters'),
  handleValidationErrors
];

const validatePosition = [
  body('PosName')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Position name must be at least 2 characters'),
  body('RequiredQualification')
    .optional()
    .trim()
    .isString()
    .withMessage('Required qualification must be a string'),
  handleValidationErrors
];

const validateUserRegistration = [
  body('UserName')
    .trim()
    .isLength({ min: 3 })
    .withMessage('Username must be at least 3 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be alphanumeric (underscores allowed)'),
  body('Email')
    .isEmail()
    .withMessage('Must be a valid email')
    .normalizeEmail(),
  body('Password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain an uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain a lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a digit')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain a special character'),
  body('SecurityQuestions')
    .optional()
    .custom((value) => {
      if (typeof value === 'string') {
        try {
          JSON.parse(value);
          return true;
        } catch {
          return false;
        }
      }
      return true;
    })
    .withMessage('Security questions must be valid JSON'),
  handleValidationErrors
];

const validateLogin = [
  body('UserName')
    .trim()
    .notEmpty()
    .withMessage('Username is required'),
  body('Password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

module.exports = {
  validateEmployee,
  validateDepartment,
  validatePosition,
  validateUserRegistration,
  validateLogin,
  handleValidationErrors
};
