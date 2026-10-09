

const express = require('express');

const bodyParser = require('body-parser');

const migrate = require('./utils/umzug');
const authRoutes = require('./routes/auth');
const passport = require('passport');
const cors = require('cors');

const app = express();

require('./config/passport');


app.use(cors({
  origin: "http://frontend:5173"
}));


app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/', (req, res) => {
  return res.json({ 'message': "this is the homepage" });
});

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