const axios = require('axios');
const { OAuth2Client } = require("google-auth-library");
const { Router } = require("express");
const { body, validationResult } = require('express-validator');
const { login, register, dashboard } = require("../controllers/auth");
const authenticateJWT = require("../authenticateJWT");
const router = Router();
const oauth2Client = new OAuth2Client();

const validateResult = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    });
  }
  next();
};

// const validateRegister = [
//   body('fullName').isLength({ min: 4 }).notEmpty().withMessage('oops: Name is required.').trim().escape(),
//   body('email').isEmail().notEmpty().withMessage('oops: Email is required.').trim().escape(),
//   body('password').isLength({ min: 8 }).withMessage('oops: Passowrd must be at least 8 characters long.').trim().escape(),
// ];

const validateLogin = [
  body('email').isEmail().notEmpty().withMessage('Oops: Email is required.').trim().escape(),
  body('password').notEmpty().withMessage('Oops: Password is required.').trim().escape(),
]


router.post('/oauth',
	validateResult,
	async (req, res) => {
		try {
			const code = req.headers.authorization;
			console.log(`code: ${code}`);
			
			const response = await axios.post(
				'https://oauth2.googleapis.com/token',
				{
					code,
					client_id: '587301-d27f8hofgi6i0.apps.googleusercontent.com',
					client_secret: 'GOCSPX-u02eNWutQVi',
					redirect_uri: 'postmessage',
					grant_type: 'authorization_code'
				});

				const accessToken = response.data.access_token;


				const userResponse = await axios.get(
					'https://www.googleapis.com/oauth2/v3/userinfo',
					{
						headers: {
							Authorization: `Bearer ${accessToken}`
						}
					}
				);	
				res.status(200).json({ message: 'Authentication successful' });
			}catch (error) {
				res.status(500).json({ message: 'Failed to save code' });
			}
});

router.post('/register', validateResult, register);

router.post('/login',
    validateLogin,
	validateResult,
    login);

router.get('/dashboard',
  authenticateJWT,
  dashboard);

module.exports = router;