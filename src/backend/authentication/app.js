

const express = require('express');

const bodyParser = require('body-parser');

const migrate = require('./utils/umzug');
const authRoutes = require('./routes/auth');
const publicApis = require('./routes/publicApis');
const apiRoutes = require('./routes/apis');
const passport = require('passport');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();

require('./config/passport');
require('./strategies/google-auth');
require('./strategies/passwordReset');

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

app.use(cookieParser());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/api/v1', publicApis);
app.use('/api', apiRoutes);

async function startServer() {
	try
	{
		await migrate.ConnectToDB();
		await migrate.runMigrations();
	}
	catch (error) {
		console.log(error);
	}
}

startServer();

module.exports = app;