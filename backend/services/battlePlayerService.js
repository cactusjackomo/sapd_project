import Account from '../models/AccountModel.js';
import CardService from './CardService.js';
import { getOwner, getTokenMetadata, parseTokenId } from './nftOwnership.js';
import ErroreGiocatore from '../utils/ErroreGiocatore.js';

const normalizza = (valore) => String(valore ?? '').trim().toLowerCase();

export async function buildPlayer(userId, tokenIdGrezzo) {
    const tokenId = parseTokenId(tokenIdGrezzo);

    const account = await Account.findById(userId).lean();
    if (!account) throw new ErroreGiocatore('Account non trovato');

    // La carta deve essere davvero nel tuo wallet, secondo la blockchain
    const proprietario = await getOwner(tokenId);
    if (proprietario !== account.walletAddress) {
        throw new ErroreGiocatore('Questa carta non appartiene al tuo wallet');
    }

    const { name, tipo } = await getTokenMetadata(tokenId);
    const catalogo = await CardService.getAllCards();

    console.log('2 - battlePlayerService:');

    console.table(catalogo.map(carta => ({
        nome: carta.nome,
        personale: String(carta.mossaPersonalizzata._id),
        comune: String(carta.mossaComune._id)
    })));

    const trovate = catalogo.filter(
        (carta) => normalizza(carta.nome) === normalizza(name) && normalizza(carta.tipo) === normalizza(tipo)
    );
    if (trovate.length !== 1) throw new ErroreGiocatore('Carta non presente nel catalogo di gioco');

    return {
        userId: String(account._id),
        username: account.nomeUtente?.trim() || `Giocatore ${account.walletAddress.slice(0, 6)}`,
        walletAddress: account.walletAddress,
        tokenId: tokenId.toString(),
        card: trovate[0]
    };
}