import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getSummary, monthlyReport } from '../controllers/reportsController.js';

const router = express.Router();

router.get('/', authMiddleware, getSummary);
router.get('/monthly', authMiddleware, monthlyReport);

export default router;
