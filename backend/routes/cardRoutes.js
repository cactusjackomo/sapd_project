import express from 'express';
import ControlloToken from '../middleware/authMiddleware.js';
import Card from '../models/CardModel.js';
import '../models/MoveModel.js';

const router = express.Router();

// Catalogo di gioco: non rappresenta una prova di proprietà NFT.
router.get('/', ControlloToken, async (_req, res) => {
    try {
        const cards = await Card.find()
            .select('nome tipo hp mossaPersonalizzata')
            .populate('mossaPersonalizzata', 'nome descrizione categoria tipologia danno sideEffect')
            .populate('mossaComune', 'nome descrizione categoria tipologia danno sideEffect tipo')
            .lean();
        res.json({ cards });
    } catch (error) {
        console.error('Errore catalogo carte:', error.message);
        res.status(500).json({ message: 'Impossibile caricare le statistiche delle carte.' });
    }
});

export default router;
