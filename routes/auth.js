import express from 'express';
import { register, login, updateRole } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.put('/role', authMiddleware, updateRole);

export default router;
