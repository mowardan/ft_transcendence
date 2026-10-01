const express = require('express');
const migrate = require('umzug');
const bodyParser = require('body-parser');
const port = process.env.port || 8081;
const authRoutes = require('./routes/auth');
const passport = require('passport');
const cors = require('cors');
const { sequelize } = require('./models');

require('dotenv').config();
require('./config/passport');
const app = express();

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
		await sequelize.authenticate()
			.then(() => console.log("database connected"))
			.catch(err => console.log("error database connection"));
		await migrate;
		app.listen(port, () => console.log(`Listening on port ${port}...`));
	}
	catch (error) {
		console.log(error);
	}
}

startServer();