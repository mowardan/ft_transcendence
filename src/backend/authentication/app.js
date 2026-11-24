const express = require('express');

const bodyParser = require('body-parser');

const authRoutes = require('./routes/auth');
const publicApis = require('./routes/publicApis');
const apiRoutes = require('./routes/apis');
const healthRoutes = require('./routes/health');
const passport = require('passport');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const app = express();



require('./strategies/JWTStrategy');
require('./strategies/google-auth');
require('./strategies/passwordReset');

app.use(cors({
    origin: "https://localhost:5400",
    credentials: true,
}))

app.use(cookieParser());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.set('json spaces', 2);
app.use(passport.initialize());

app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/v1', publicApis);
app.use('/api', apiRoutes);

module.exports = app;
