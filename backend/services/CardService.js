import Card from '../models/CardModel.js';
import '../models/MoveModel.js';


class CardService {

    normalizeCard(card) {
        const data = card.toObject();

        data._id = card._id.toString();

        if (card.mossaPersonalizzata) {
            data.mossaPersonalizzata._id = card.mossaPersonalizzata._id.toString();
        }

        if (card.mossaComune) {
            data.mossaComune._id = card.mossaComune._id.toString();
        }

        return data;
    }


    async getCardById(cardId) {

        const card = await Card.findById(cardId)
            .populate('mossaPersonalizzata')
            .populate('mossaComune');

        if (!card) {
            throw new Error('Carta non trovata');
        }

        return this.normalizeCard(card);
    }

    async getAllCards() {
        
        const cards = await Card.find()
            .populate('mossaPersonalizzata')
            .populate('mossaComune');

        return cards.map(card => this.normalizeCard(card));
    }
}

export default new CardService();