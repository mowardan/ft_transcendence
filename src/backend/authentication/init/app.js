const express = require('express');
const bodyParser = require('body-parser');
const { body } = require('express-validator');
const port = 5000;
const authRoutes = require('./routes/auth');


require('dotenv').config();

const app = express();

app.use('/api', authRoutes);
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use('/', (req, res, next) => {
  return res.json({ 'message': "this is the homepage." });
});

app.listen(port, () => console.log(`Listening on port ${port}...`));