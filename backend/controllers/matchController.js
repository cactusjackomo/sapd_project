import Match from '../models/Match.js';

export const playTurn = async (req, res) => {
    try {
        const { id } = req.params;
        const { mossaIndex } = req.body;
        const userId = req.account.id;

        const match = await Match.findById(id).populate('card1').populate('card2');
        if (!match) {
            return res.status(404).json({ message: 'Partita non trovata' });
        }
        if (match.status !== 'IN_PROGRESS') {
            return res.status(400).json({ message: 'La partita non è in corso' });
        }
        if (match.currentTurn.toString() !== userId) {
            return res.status(403).json({ message: 'Non è il tuo turno' });
        }

        const isPlayer1 = match.player1.toString() === userId;
        const mia = isPlayer1 ? match.card1 : match.card2;
        const avversarioId = isPlayer1 ? match.player2 : match.player1;
        const campoHp = isPlayer1 ? 'hp2' : 'hp1';

        if (!Number.isInteger(mossaIndex) || !mia.mosse[mossaIndex]) {
            return res.status(400).json({ message: 'Mossa non valida (usa 0 oppure 1)' });
        }

        const mossa = mia.mosse[mossaIndex];
        const dannoReale = Math.min(mossa.danno, match[campoHp]);
        const nuoviHp = match[campoHp] - dannoReale;
        const finita = nuoviHp === 0;

        const aggiornamento = {
            $set: {
                [campoHp]: nuoviHp,
                currentTurn: finita ? null : avversarioId,
                ...(finita && { status: 'FINISHED', winner: userId })
            },
            $push: {
                turnsLog: {
                    player: userId,
                    moveName: mossa.nome,
                    damageDealt: dannoReale
                }
            }
        };

        const aggiornata = await Match.findOneAndUpdate(
            { _id: id, status: 'IN_PROGRESS', currentTurn: userId },
            aggiornamento,
            { new: true }
        );

        if (!aggiornata) {
            return res.status(409).json({ message: 'Il turno è già stato giocato' });
        }

        res.json(aggiornata);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Errore del server' });
    }
};