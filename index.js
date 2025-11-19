import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { sequelize } from './models/index.js';
import { DataTypes } from 'sequelize';
import authRoutes from './routes/auth.js';
import internsRoutes from './routes/interns.js';
import noticesRoutes from './routes/notices.js';
import tasksRoutes from './routes/tasks.js';
import reportsRoutes from './routes/reports.js';
import documentsRoutes from './routes/documents.js';
import devRoutes from './routes/dev.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => res.json({ ok: true, message: 'StageUp backend running' }));

app.use('/api/auth', authRoutes);
app.use('/api/interns', internsRoutes);
app.use('/api/notices', noticesRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/dev', devRoutes);

async function start() {
  try {
    // Authenticate and ensure basic syncing
    await sequelize.authenticate();
    await sequelize.sync();

    // Ensure `cpf` column exists on `Interns` table (safe migration)
    try {
      const qi = sequelize.getQueryInterface();
      const tableDesc = await qi.describeTable('Interns').catch(() => null);
      if (!tableDesc) {
        // Table not present? Create all models tables
        await sequelize.sync();
      } else if (!Object.prototype.hasOwnProperty.call(tableDesc, 'cpf')) {
        console.log('Adding missing column `cpf` to Interns table');
        await qi.addColumn('Interns', 'cpf', { type: DataTypes.STRING, allowNull: true });
      }
    } catch (mErr) {
      console.warn('Schema migration check failed:', mErr && mErr.message);
    }

    app.listen(PORT, () => console.log(`Backend listening on http://localhost:${PORT} (db ready)`));
  } catch (err) {
    console.error('Failed to start server', err);
  }
}

start();
