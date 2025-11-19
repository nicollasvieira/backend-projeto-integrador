import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  listInterns,
  createIntern,
  deleteIntern,
  importUpload,
} from '../controllers/internsController.js';

const router = express.Router();

router.get('/', authMiddleware, listInterns);
router.post('/', authMiddleware, createIntern);
router.delete('/:id', authMiddleware, deleteIntern);
router.post('/import', authMiddleware, ...importUpload);

export default router;
