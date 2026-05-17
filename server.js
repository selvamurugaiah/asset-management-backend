require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');
const reminderJob = require('./src/utils/reminderJob');
const aiDailySummary = require('./src/jobs/aiDailySummary');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    reminderJob.start();
    aiDailySummary.start();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });
