const express = require('express');
const bodyParser = require('body-parser');
const { body } = require('express-validator');
const port = process.env.port || 5001;
const authRoutes = require('./routes/auth');
const passport = require('passport');

require('dotenv').config();
require('./config/passport');

const app = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/', (req, res) => {
  return res.json({ 'message': "this is the homepage." });
});

app.listen(port, () => console.log(`Listening on port ${port}...`));