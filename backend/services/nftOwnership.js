import { Contract, JsonRpcProvider } from 'ethers';
import ErroreGiocatore from '../utils/ErroreGiocatore.js';

const ABI = [
    'function ownerOf(uint256 tokenId) view returns (address)',
    'function tokenURI(uint256 tokenId) view returns (string)'
];

let contract;

function getContract() {
    if (contract) return contract;
    const { RPC_URL, CARD_NFT_ADDRESS } = process.env;
    if (!RPC_URL || !CARD_NFT_ADDRESS) {
        throw new Error('Configura RPC_URL e CARD_NFT_ADDRESS nel .env del backend');
    }
    contract = new Contract(CARD_NFT_ADDRESS, ABI, new JsonRpcProvider(RPC_URL));
    return contract;
}

export function parseTokenId(value) {
    const testo = String(value ?? '').trim();
    if (!/^\d{1,30}$/.test(testo)) throw new ErroreGiocatore('Carta non valida');
    return BigInt(testo);
}

// Indirizzo del proprietario in minuscolo, oppure null se il token non esiste
export async function getOwner(tokenId) {
    try {
        return (await getContract().ownerOf(tokenId)).toLowerCase();
    } catch (error) {
        if (error.code === 'CALL_EXCEPTION') return null;
        throw error;
    }
}

// Il tokenURI di un NFT non cambia: i metadati si possono tenere in memoria
const cacheMetadati = new Map();

export async function getTokenMetadata(tokenId) {
    const chiave = tokenId.toString();
    if (cacheMetadati.has(chiave)) return cacheMetadati.get(chiave);

    const gateway =
        process.env.IPFS_GATEWAY ||
        'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

    const uri = await getContract().tokenURI(tokenId);
    if (!uri.startsWith('ipfs://')) throw new Error('tokenURI non supportato');

    const base = gateway.endsWith('/') ? gateway : `${gateway}/`;
    const risposta = await fetch(base + uri.slice('ipfs://'.length).replace(/^ipfs\//, ''), {
        signal: AbortSignal.timeout(10000)
    });
    if (!risposta.ok) throw new Error('Metadati non raggiungibili');

    const metadati = await risposta.json();
    const risultato = {
        name: metadati.name,
        tipo: metadati.attributes?.find((a) => a.trait_type === 'Tipo')?.value
    };
    cacheMetadati.set(chiave, risultato);
    return risultato;
}