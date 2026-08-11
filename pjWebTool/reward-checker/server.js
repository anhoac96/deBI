require('dotenv').config();
const express = require('express');
const app = express();
const path = require('path');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const queryRoutes = require('./routes/queryRoutes');
app.use('/', queryRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`✅ Server chạy tại http://localhost:${port}`));
