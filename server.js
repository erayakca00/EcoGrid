const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./src/config/db');
const { startGrpcServer } = require('./src/services/grpcServer');
const { startSoapServer } = require('./src/services/soapServer');
const apiRoutes = require('./src/routes/api'); // <--- Added

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', apiRoutes); // <--- Added

app.get('/', (req, res) => {
  res.json({ message: 'EcoGrid Backend is Running' });
});

const PORT = process.env.PORT || 3000;

startGrpcServer();
startSoapServer();

app.listen(PORT, () => {
  console.log(`🚀 HTTP Server running on port ${PORT}`);
});