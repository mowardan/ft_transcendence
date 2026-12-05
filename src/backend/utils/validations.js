
const { body, param } = require('express-validator');
const { validationResult } = require('express-validator');


exports.validateRegister = [
  body('fullName').isString().withMessage('Name must be text.').bail().trim().notEmpty().withMessage('Name is required.').bail().isLength({ min: 4, max: 10 }).withMessage('Name must be at between 4 and 10 characters.').escape(),
  body('email').isString().withMessage('Email must be text.').bail().trim().notEmpty().withMessage('Email is required.').bail().isEmail().withMessage('Enter a valid email address.').escape(),
  body('password').isString().withMessage('Password must be text.').bail().custom(password => password.trim().length > 0).withMessage('Password is required.').bail().isLength({ min: 8, max: 32 }).withMessage('Password must be between 8 and 32 characters long.'),
];

exports.validateLogin = [
  body('email').isString().withMessage('Email must be text.').bail().trim().notEmpty().withMessage('Email is required.').bail().isEmail().withMessage('Enter a valid email address.').escape(),
  body('password').isString().withMessage('Password must be text.').bail().custom(password => password.trim().length > 0).withMessage('Password is required.'),
];

exports.passwordValidator = [
  body('newPassword').isString().withMessage('Password must be text.').bail().custom(password => password.trim().length > 0).withMessage('Password is required.').bail().isLength({ min: 8, max: 32 }).withMessage('New password must be between 8 and 32 characters long.')
]

exports.validateChangePassword = [
  body('currentPassword').isString().withMessage('Current password must be text.').bail().custom(password => password.trim().length > 0).withMessage('Current password is required.').bail().isLength({ min: 8, max: 32 }).withMessage('Password must be between 8 and 32 characters long.'),
  body('newPassword').isString().withMessage('Password must be text.').bail().custom(password => password.trim().length > 0).withMessage('Password is required.').bail().isLength({ min: 8, max: 32 }).withMessage('Password must be between 8 and 32 characters long.'),
]

exports.validateAvatarUrl = [
  body("avatarUrl")
    .isString().withMessage("Avatar URL must be a text.").bail()
    .trim()
    .notEmpty().withMessage('an avatar should be attached.').bail()
    .isURL({ require_protocol: true, protocols: ["https"] })
    .withMessage("Enter a valid HTTPS avatar URL.")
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

const createEmailValidator = (fieldName) => {
    return body(fieldName)
        .isString()
        .withMessage('Email must be text.')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Email is required.')
        .bail()
        .isLength({ max: 60 })
        .withMessage('Email must be 60 characters or fewer.')
        .bail()
        .isEmail()
        .withMessage('Enter a valid email address.')
        .escape()
};

exports.validateEmail = createEmailValidator('email');
exports.validateShareEmail = createEmailValidator('recipient_email');

exports.validateUserInfo = [
  body('fullName').isString().withMessage('Name must be text.').bail().trim().notEmpty().withMessage('Name is required.').bail().isLength({ min: 4, max: 10 }).withMessage('Name must be at least 4 characters long.').escape()
]

exports.validateIdParameter = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("ID must be a positive integer."),
]

exports.validateFileId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("ID must be a positive integer.")
]

exports.validateFilenamePatch = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("ID must be a positive integer."),

  body("filename")
    .isString()
    .withMessage("Filename must be text.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Filename is required.")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Filename must be 255 characters or fewer.")
    .bail()
    .custom((filename) => !/[\/\\\u0000-\u001F\u007F]/.test(filename))
    .withMessage("Filename cannot contain path separators or control characters."),
];

exports.validate2FACode = [
  body('code').isString().bail().matches(/^\d{6}$/).withMessage('code must be six digits.')
]
