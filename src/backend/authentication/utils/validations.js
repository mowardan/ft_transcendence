
const { body } = require('express-validator');
const { validationResult } = require('express-validator');


exports.validateRegister = [
  body('fullName').isString().withMessage('Name must be text.').bail().trim().notEmpty().withMessage('Name is required.').bail().isLength({ min: 4 }).withMessage('Name must be at least 4 characters long.').escape(),
  body('email').isString().withMessage('Email must be text.').bail().trim().notEmpty().withMessage('Email is required.').bail().isEmail().withMessage('Enter a valid email address.').escape(),
  body('password').isString().withMessage('Password must be text.').bail().trim().notEmpty().withMessage('Password is required.').bail().isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.').escape(),
];

exports.validateLogin = [
  body('email').isString().withMessage('Email must be text.').bail().trim().notEmpty().withMessage('Email is required.').bail().isEmail().withMessage('Enter a valid email address.').escape(),
  body('password').isString().withMessage('Password must be text.').bail().trim().notEmpty().withMessage('Password is required.').escape(),
];

exports.passwordValidator = [
  body('newPassword').isString().withMessage('Password must be text.').bail().trim().notEmpty().withMessage('Password is required.').bail().isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.').escape()
]

exports.validateChangePassword = [
  body('currentPassword').isString().withMessage('Current password must be text.').bail().trim().notEmpty().withMessage('Current password is required.').bail().isLength({ min: 8 }).withMessage('Current password must be at least 8 characters long.').escape(),
  body('newPassword').isString().withMessage('Password must be text.').bail().trim().notEmpty().withMessage('Password is required.').bail().isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.').escape(),
]

exports.validateResult = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    });
  }
  next();
};

exports.validateEmail = [
  body('email').isString().withMessage('Email must be text.').bail().trim().notEmpty().withMessage('Email is required.').bail().isEmail().withMessage('Enter a valid email address.').escape()
]

exports.validateUserInfo = [
  body('fullName').isString().withMessage('Name must be text.').bail().trim().notEmpty().withMessage('Name is required.').bail().isLength({ min: 4 }).withMessage('Name must be at least 4 characters long.').escape()
]
