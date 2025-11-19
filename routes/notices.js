import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { listNotices, createNotice, markRead } from '../controllers/noticesController.js';

const router = express.Router();

router.get('/', authMiddleware, listNotices);
router.post('/', authMiddleware, createNotice);
router.post('/:id/read', authMiddleware, markRead);

export default router;
