import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { uploadDoc, listDocs } from '../controllers/documentsController.js';

const router = express.Router();

router.post('/upload', authMiddleware, ...uploadDoc);
router.get('/', authMiddleware, listDocs);

export default router;
