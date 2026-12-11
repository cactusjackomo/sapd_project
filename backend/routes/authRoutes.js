// routes/authRoutes.js
import express from 'express';
import { walletNonce, walletLogin, logoutUser, refreshToken, getMe } from '../controllers/authController.js';
import ControlloToken from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/wallet/nonce', walletNonce);   // pubbliche
router.post('/wallet/login', walletLogin);
router.post('/logout', logoutUser);
router.post('/refresh', refreshToken);
router.get('/me', ControlloToken, getMe); // protetta

export default router;