import Card from '../models/CardModel.js';
import '../models/MoveModel.js';

console.log('CARDSERVICE CARICATO:', import.meta.url);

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

        console.log('1 - CardService:', {
            carta: data.nome,
            personale: data.mossaPersonalizzata._id,
            comune: data.mossaComune._id,
            tipoPersonale: typeof data.mossaPersonalizzata._id,
            tipoComune: typeof data.mossaComune._id
});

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

        console.log('GET ALL CARDS CHIAMATO');

        const cards = await Card.find()
            .populate('mossaPersonalizzata')
            .populate('mossaComune');

        return cards.map(card => this.normalizeCard(card));
    }
}

export default new CardService();