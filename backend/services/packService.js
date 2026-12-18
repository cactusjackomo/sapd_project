import { randomInt } from 'node:crypto';
import Account from '../models/AccountModel.js';
import Card from '../models/CardModel.js';
import Pack from '../models/PackModel.js';
import { CardTypes } from '../constants/CardTypes.js';

const DROP_RATES = [
    [CardTypes.CORSO_L, 50],
    [CardTypes.MENSA, 22],
    [CardTypes.BRUCOLI, 22],
    [CardTypes.CREATORI, 6]
];

export function drawType() {
    let n = randomInt(100); // 0-99
    for (const [tipo, peso] of DROP_RATES) {
        if (n < peso) return tipo;
        n -= peso;
    }
}

export function giveWelcomePack(accountId) {
    return Pack.updateOne(
        { account: accountId, slot: 'welcome' },
        { $setOnInsert: { opened: false } },
        { upsert: true }
    );
}

export async function giveHourlyPacks() {
    // in modalità prova l'etichetta arriva fino al minuto (16 caratteri), altrimenti all'ora (13)
    const slotLength = process.env.PACK_DROP_EVERY_MINUTE === 'true' ? 16 : 13;
    const slot = new Date().toISOString().slice(0, slotLength); // es. 2026-12-18T15:42
    const accounts = await Account.find({}, '_id').lean();
    if (!accounts.length) return;

    await Pack.bulkWrite(accounts.map(({ _id }) => ({
        updateOne: {
            filter: { account: _id, slot },
            update: { $setOnInsert: { opened: false } },
            upsert: true
        }
    })));
}

export async function openPack(packId, accountId) {
    if (!await Pack.exists({ _id: packId, account: accountId, opened: false })) return null;

    const tipo = drawType();
    const [card] = await Card.aggregate([{ $match: { tipo } }, { $sample: { size: 1 } }]);
    if (!card) throw new Error(`Nessuna carta di tipo ${tipo}`);

    // atomico: lo stesso pacchetto non si apre due volte
    const pack = await Pack.findOneAndUpdate(
        { _id: packId, account: accountId, opened: false },
        { opened: true, card: card._id },
        { returnDocument: 'after' }
    );
    if (!pack) return null;

    await Account.updateOne({ _id: accountId }, { $push: { cartePossedute: card._id } });
    return card;
}