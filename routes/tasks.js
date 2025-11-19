import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  createTask,
  listTasks,
  uploadDelivery,
  addFeedback,
  getTaskDetails,
  overviewTasks,
} from '../controllers/tasksController.js';

const router = express.Router();

router.get('/', authMiddleware, listTasks);
router.post('/', authMiddleware, createTask);
router.post('/:taskId/deliver', authMiddleware, ...uploadDelivery);
router.post('/feedback', authMiddleware, addFeedback);
router.get('/:id', authMiddleware, getTaskDetails);
router.get('/overview', authMiddleware, overviewTasks);

export default router;
