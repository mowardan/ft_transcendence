
const { body } = require('express-validator');

exports.validateRegister = [
  body('fullName').isLength({ min: 4 }).notEmpty().withMessage('oops: Name is required.').trim().escape(),
  body('email').isEmail().notEmpty().withMessage('oops: Email is required.').trim().escape(),
  body('password').isLength({ min: 8 }).withMessage('oops: Passowrd must be at least 8 characters long.').trim().escape(),
];

exports.validateLogin = [
  body('email').isEmail().notEmpty().withMessage('Oops: Email is required.').trim().escape(),
  body('password').notEmpty().withMessage('Oops: Password is required.').trim().escape(),
];