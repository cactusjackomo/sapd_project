import express from 'express';
import mongoose from 'mongoose';
import ControlloToken from '../middleware/authMiddleware.js';
import Pack from '../models/PackModel.js';
import { openPack } from '../services/packService.js';

const router = express.Router();

// Pacchetti ancora chiusi dell'utente
router.get('/', ControlloToken, async (req, res) => {
    try {
        const packs = await Pack.find({ account: req.user, opened: false })
            .select('slot createdAt')
            .sort({ createdAt: 1 })
            .lean();
        res.json({ packs });
    } catch (error) {
        console.error('Errore elenco pacchetti:', error.message);
        res.status(500).json({ message: 'Errore server' });
    }
});

// Apre un pacchetto e restituisce la carta ottenuta
router.post('/:id/open', ControlloToken, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'ID pacchetto non valido' });
    }
    try {
        const card = await openPack(req.params.id, req.user);
        if (!card) {
            return res.status(404).json({ message: 'Pacchetto non trovato o già aperto' });
        }
        res.json({ card });
    } catch (error) {
        console.error('Errore apertura pacchetto:', error.message);
        res.status(500).json({ message: 'Impossibile aprire il pacchetto' });
    }
});

export default router;