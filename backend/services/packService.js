import { randomInt } from 'node:crypto';
import Account from '../models/AccountModel.js';
import Card from '../models/CardModel.js';
import Pack from '../models/PackModel.js';
import { CardTypes } from '../constants/CardTypes.js';
import { CardsData } from '../data/CardsData.js';
import { mintCardNft } from './nftOwnership.js';

const DROP_RATES = [
    [CardTypes.CORSO_L, 50],
    [CardTypes.MENSA, 22],
    [CardTypes.BRUCOLI, 22],
    [CardTypes.CREATORI, 6]
];

const TOKEN_URI_BY_SLUG = new Map(
    CardsData.map((c) => [
        c.metadataFile
            .replace(/^--|\.json$/g, '')
            .replaceAll('-', ' ')
            .trim()
            .toLowerCase(),
        c.tokenUri
    ])
);

function resolveCardTokenUri(card) {
    if (card?.tokenUri) return card.tokenUri;
    const key = String(card?.nome || '').trim().toLowerCase();
    return TOKEN_URI_BY_SLUG.get(key) || '';
}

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
    const account = await Account.findById(accountId, 'walletAddress').lean();
    if (!account?.walletAddress) {
        throw new Error('Collega un wallet MetaMask per aprire il pacchetto');
    }

    const packCandidate = await Pack.findOne({ _id: packId, account: accountId, opened: false })
        .select('_id')
        .lean();
    if (!packCandidate) return null;

    const tipo = drawType();
    const [card] = await Card.aggregate([{ $match: { tipo } }, { $sample: { size: 1 } }]);
    if (!card) throw new Error(`Nessuna carta di tipo ${tipo}`);

    const tokenUri = resolveCardTokenUri(card);
    if (!tokenUri) {
        throw new Error(`tokenUri mancante per la carta ${card.nome}`);
    }

    // atomico: lo stesso pacchetto non si apre due volte
    const pack = await Pack.findOneAndUpdate(
        { _id: packId, account: accountId, opened: false },
        { $set: { opened: true, card: card._id } },
        { returnDocument: 'after' }
    );
    if (!pack) return null;

    try {
        const { txHash, tokenId } = await mintCardNft(account.walletAddress, tokenUri);
        const normalizedTokenId = tokenId != null ? String(tokenId) : null;

        await Pack.updateOne(
            { _id: pack._id },
            { $set: { mintTxHash: txHash, tokenId: normalizedTokenId } }
        );
        await Account.updateOne(
            { _id: accountId },
            { $push: { cartePossedute: card._id } }
        );

        return {
            ...card,
            tokenUri,
            tokenId: normalizedTokenId,
            mintTxHash: txHash
        };
    } catch (error) {
        // Ripristina il pacchetto se il mint on-chain fallisce
        await Pack.updateOne(
            { _id: pack._id },
            { $set: { opened: false }, $unset: { card: '', mintTxHash: '', tokenId: '' } }
        );
        throw error;
    }
}
