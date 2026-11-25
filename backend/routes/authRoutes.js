// routes/authRoutes.js
import express from 'express';
const router = express.Router();
import * as authController from '../controllers/authController.js';

// POST /api/auth/register
router.post('/register', authController.registerUser);

// POST /api/auth/login
router.post('/login', authController.loginUser);

// POST /api/auth/logout
router.post('/logout', authController.logoutUser);

// POST /api/auth/refresh 
router.post('/refresh', authController.refreshToken);

export default router;