import 'dotenv/config';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Account from '../models/AccountModel.js';
import Card from '../models/CardModel.js';
import Pack from '../models/PackModel.js';
import { CardTypes } from '../constants/CardTypes.js';
import { drawType, giveWelcomePack, giveHourlyPacks, openPack } from '../services/packService.js';

// database separato: viene cancellato a ogni esecuzione
await mongoose.connect(process.env.MONGODB_URI, { dbName: 'packtest' });
await mongoose.connection.dropDatabase();
await Pack.syncIndexes();

const { insertedId: userId } = await Account.collection.insertOne({ cartePossedute: [] });
await Card.collection.insertMany(Object.values(CardTypes).map(tipo => ({ nome: `Test ${tipo}`, tipo })));

await giveWelcomePack(userId);
await giveWelcomePack(userId);
await giveHourlyPacks();
await giveHourlyPacks();

const packs = await Pack.find({ account: userId });
assert.equal(packs.length, 2);

for (const p of packs) {
    const card = await openPack(p._id, userId);
    console.log('Trovata:', card.nome);
    assert.equal(await openPack(p._id, userId), null);
}

const user = await Account.findById(userId).lean();
assert.equal(user.cartePossedute.length, 2);

const count = {};
for (let i = 0; i < 100000; i++) {
    const t = drawType();
    count[t] = (count[t] || 0) + 1;
}
for (const [tipo, n] of Object.entries(count)) console.log(tipo, (n / 1000).toFixed(1) + '%');

console.log('Test superato');
await mongoose.disconnect();