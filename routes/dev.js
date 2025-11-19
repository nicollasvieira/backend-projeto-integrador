import express from 'express';
import { resetDatabase, normalizeEmails } from '../controllers/devController.js';

const router = express.Router();

router.post('/reset', resetDatabase);
router.post('/normalize-emails', normalizeEmails);

export default router;
