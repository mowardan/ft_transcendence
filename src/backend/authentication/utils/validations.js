
const { body } = require('express-validator');
const { validationResult } = require('express-validator');


exports.validateRegister = [
  body('fullName').isLength({ min: 4 }).notEmpty().withMessage('oops: Name is required.').trim().escape(),
  body('email').isEmail().notEmpty().withMessage('oops: Email is required.').trim().escape(),
  body('password').isLength({ min: 8 }).withMessage('oops: Passowrd must be at least 8 characters long.').trim().escape(),
];

exports.validateLogin = [
  body('email').isEmail().notEmpty().withMessage('Oops: Email is required.').trim().escape(),
  body('password').notEmpty().withMessage('Oops: Password is required.').trim().escape(),
];

exports.validateChangePassword = [
  body('currentPassword').notEmpty().withMessage('Oops: current password is required.').isLength({ min: 8 }).withMessage('Oops: current password must be at least 8 characters long.').trim().escape(),
  body('newPassword').notEmpty().withMessage('Oops: new password is required.').isLength({ min: 8 }).withMessage('Oops: new password must be at least 8 characters long.').trim().escape(),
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

exports.validateUserInfo = [
  body('fullName').isLength({ min: 4 }).notEmpty().withMessage('Oops: current password is required.').trim().escape()
]
