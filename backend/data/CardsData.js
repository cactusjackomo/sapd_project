import { MoveTypes } from '../constants/MoveConstants.js';

export const CardsData = [
    {
        metadataFile: '--angelo.json',
        hp: 100,

        mossaPersonalizzata: {
            nome: 'Attacco Angelo',
            descrizione: 'Infligge 20 danni base.',
            tipologia: MoveTypes.DANNO,
            danno: 20
        }
    },
    {
        metadataFile: '--toty.json',
        hp: 120,

        mossaPersonalizzata: {
            nome: 'Attacco Toty',
            descrizione: 'Infligge 25 danni base.',
            tipologia: MoveTypes.DANNO,
            danno: 25
        }
    },

    {
        metadataFile: '--de-maso.json',
        hp: 120,

        mossaPersonalizzata: {
            nome: 'Attacco omofobo',
            descrizione: 'Infligge 25 danni base.',
            tipologia: MoveTypes.DANNO,
            danno: 100
        }
    },
];