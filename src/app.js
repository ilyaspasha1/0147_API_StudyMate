const express = require('express');
const { sendSuccess } = require('./utils/apiResponse');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/api/health', (req, res) => {
  return sendSuccess(res, {
    message: 'StudyMate API is running',
    data: {
      status: 'ok',
      service: 'studymate-api',
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = app;
