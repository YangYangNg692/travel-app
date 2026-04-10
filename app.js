const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const appRoutes = require('./routes/applications');
const approvalRoutes = require('./routes/approvals');
const applications = require('./routes/applications');
app.use('/applications', applications);

const app = express();

app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/applications', appRoutes);
app.use('/approvals', approvalRoutes);

app.listen(5000, () => {
  console.log("Server running on port 5000");
});