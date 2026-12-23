const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, getDB } = require('./db');
const authRoutes = require('./routes/auth');
const overviewRoutes = require('./routes/overview');
const patientsRoutes = require('./routes/patients');
const appointmentsRoutes = require('./routes/appointments');
const doctorsRoutes = require('./routes/doctors');
const insightsRoutes = require('./routes/insights');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const db = await getDB();
    await db.command({ ping: 1 });
    res.json({ status: 'ok', database: db.databaseName, engine: 'MongoDB Atlas' });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/overview', overviewRoutes);
app.use('/api/patients', patientsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/doctors', doctorsRoutes);
app.use('/api/insights', insightsRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

connectDB()
  .then((db) => {
    console.log(`Connected to MongoDB Atlas (${db.databaseName})`);
    app.listen(PORT, () => {
      console.log(`CareLedger API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('\nStartup Error:', err.message);
    process.exit(1);
  });
