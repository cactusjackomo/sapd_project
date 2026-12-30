import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import ErroreGiocatore from '../utils/ErroreGiocatore.js';

const READ_ABI = [
    'function ownerOf(uint256 tokenId) view returns (address)',
    'function tokenURI(uint256 tokenId) view returns (string)'
];

const MINT_ABI = [
    'function mint(address to, string calldata uri) external returns (uint256)',
    'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
];

let readContract;

function getReadContract() {
    if (readContract) return readContract;
    const { RPC_URL, CARD_NFT_ADDRESS } = process.env;
    if (!RPC_URL || !CARD_NFT_ADDRESS) {
        throw new Error('Configura RPC_URL e CARD_NFT_ADDRESS nel .env del backend');
    }
    readContract = new Contract(CARD_NFT_ADDRESS, READ_ABI, new JsonRpcProvider(RPC_URL));
    return readContract;
}

export function parseTokenId(value) {
    const testo = String(value ?? '').trim();
    if (!/^\d{1,30}$/.test(testo)) throw new ErroreGiocatore('Carta non valida');
    return BigInt(testo);
}

// Indirizzo del proprietario in minuscolo, oppure null se il token non esiste
export async function getOwner(tokenId) {
    try {
        return (await getReadContract().ownerOf(tokenId)).toLowerCase();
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

    const uri = await getReadContract().tokenURI(tokenId);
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

export async function mintCardNft(toAddress, tokenUri) {
    const { RPC_URL, CARD_NFT_ADDRESS, NFT_MINTER_PRIVATE_KEY } = process.env;
    if (!RPC_URL || !CARD_NFT_ADDRESS || !NFT_MINTER_PRIVATE_KEY) {
        throw new Error('Configura RPC_URL, CARD_NFT_ADDRESS e NFT_MINTER_PRIVATE_KEY nel .env');
    }
    if (!toAddress) {
        throw new Error('Account senza walletAddress');
    }
    if (!tokenUri) {
        throw new Error('tokenUri mancante per la carta');
    }

    const provider = new JsonRpcProvider(RPC_URL);
    const signer = new Wallet(NFT_MINTER_PRIVATE_KEY, provider);
    const contract = new Contract(CARD_NFT_ADDRESS, MINT_ABI, signer);

    const tx = await contract.mint(toAddress, tokenUri);
    const receipt = await tx.wait();

    let tokenId = null;
    for (const log of receipt.logs ?? []) {
        try {
            const parsed = contract.interface.parseLog(log);
            if (parsed?.name === 'Transfer') {
                tokenId = parsed.args.tokenId.toString();
                break;
            }
        } catch {
            // Ignora log appartenenti ad altri contratti
        }
    }

    return { txHash: receipt.hash, tokenId };
}
