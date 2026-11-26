// routes/authRoutes.js
import express from 'express';
import {
    registerUser,
    loginUser,
    logoutUser,
    refreshToken,
    getMe
} from '../controllers/authController.js';
import ControlloToken from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshToken);
router.get('/me', ControlloToken, getMe); // protetta

export default router;