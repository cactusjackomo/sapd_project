import Card from '../models/CardModel.js';
import '../models/MoveModel.js';

class CardService {

    async getCardById(cardId) {

        const card = await Card.findById(cardId)
            .populate('mossaPersonalizzata')
            .populate('mossaComune');

        if (!card) {
            throw new Error('Carta non trovata');
        }

        return card.toObject();
    }

    async getAllCards() {

        const cards = await Card.find()
            .populate('mossaPersonalizzata')
            .populate('mossaComune');

        return cards.map(card => card.toObject());
    }
}

export default new CardService();