import { Contract, JsonRpcProvider, Wallet, ZeroAddress, getAddress, id, isHexString } from 'ethers';
import ErroreGiocatore from '../utils/ErroreGiocatore.js';

const ESCROW_ABI = [
    'function matches(bytes32) view returns (address player1, address player2, uint256 tokenId1, uint256 tokenId2, bool isLocked)',
    'function settle(bytes32 matchId, address winner, uint256 deadline, bytes calldata signature) external'
];

const EIP712_DOMAIN_NAME = 'BattleEscrow';
const EIP712_DOMAIN_VERSION = '1';
const SETTLE_TYPES = {
    Settle: [
        { name: 'matchId', type: 'bytes32' },
        { name: 'winner', type: 'address' },
        { name: 'deadline', type: 'uint256' }
    ]
};

const simulato = () => process.env.DEPOSIT_MODE === 'simulated';
const autoSettleOnChain = () => process.env.AUTO_SETTLE_ON_CHAIN !== 'false';

let cachedProvider;
let cachedProviderUrl;

function getProvider() {
    const rpcUrl = process.env.RPC_URL;
    if (!rpcUrl) {
        throw new Error('Configura RPC_URL nel .env del backend');
    }
    if (!cachedProvider || cachedProviderUrl !== rpcUrl) {
        cachedProvider = new JsonRpcProvider(rpcUrl);
        cachedProviderUrl = rpcUrl;
    }
    return cachedProvider;
}

function getEscrowAddress() {
    const address = process.env.BATTLE_ESCROW_ADDRESS;
    if (!address) {
        throw new Error('Configura BATTLE_ESCROW_ADDRESS nel .env del backend');
    }
    return getAddress(address);
}

function getChainId() {
    const raw = process.env.CHAIN_ID ?? '11155111';
    const chainId = Number(raw);
    if (!Number.isInteger(chainId) || chainId <= 0) {
        throw new Error('CHAIN_ID non valido nel .env del backend');
    }
    return chainId;
}

function getSignerWallet() {
    const key = process.env.SERVER_SIGNER_PRIVATE_KEY;
    if (!key) {
        throw new Error('Configura SERVER_SIGNER_PRIVATE_KEY nel .env del backend');
    }
    return new Wallet(key);
}

function getEscrowReadContract() {
    return new Contract(getEscrowAddress(), ESCROW_ABI, getProvider());
}

function getEscrowWriteContract() {
    const signer = getSignerWallet().connect(getProvider());
    return new Contract(getEscrowAddress(), ESCROW_ABI, signer);
}

/**
 * Converte l'identificativo della battaglia in bytes32 compatibile col contratto.
 * Se battle.matchIdOnChain (o battle.id) è già un bytes32 hex, lo usa; altrimenti lo hasha con keccak256.
 */
export function toMatchIdBytes32(battle) {
    const candidate = battle?.matchIdOnChain ?? battle?.id;
    if (typeof candidate === 'string' && isHexString(candidate, 32)) {
        return candidate.toLowerCase();
    }
    if (!candidate) {
        throw new Error('Impossibile ricavare matchId per la battaglia');
    }
    return id(String(candidate));
}

function extractWalletAddress(player) {
    const wallet = player?.walletAddress ?? player?.wallet;
    if (!wallet) {
        throw new ErroreGiocatore('Collega un wallet prima di depositare la carta');
    }
    return getAddress(wallet);
}

function extractTokenId(player) {
    const raw = player?.tokenId ?? player?.card?.tokenId ?? player?.card?.nftTokenId;
    if (raw === undefined || raw === null) {
        throw new ErroreGiocatore('La carta selezionata non ha un tokenId on-chain');
    }
    const normalized = String(raw).trim();
    if (!normalized || normalized === 'null' || normalized === 'undefined') {
        throw new ErroreGiocatore('La carta selezionata non ha un tokenId on-chain');
    }
    return BigInt(normalized);
}

function extractWinnerAddress(battle) {
    const winner = battle?.winner;
    let wallet = winner?.walletAddress ?? winner?.wallet;

    if (!wallet) {
        const winnerId = winner?.userId ?? winner?.id ?? battle?.winnerId;
        if (winnerId != null && Array.isArray(battle?.players)) {
            const matchedPlayer = battle.players.find(
                (p) => String(p.userId) === String(winnerId)
            );
            wallet = matchedPlayer?.walletAddress ?? matchedPlayer?.wallet;
        }
    }

    if (!wallet) {
        throw new Error('Wallet del vincitore non disponibile per la firma');
    }
    return getAddress(wallet);
}

/**
 * Firma EIP-712 per BattleEscrow.settle(matchId, winner, deadline, signature).
 */
export async function signMatchSettlement({
                                              escrowAddress = getEscrowAddress(),
                                              chainId = getChainId(),
                                              matchId,
                                              winner,
                                              deadline,
                                              signerWallet = getSignerWallet()
                                          }) {
    const domain = {
        name: EIP712_DOMAIN_NAME,
        version: EIP712_DOMAIN_VERSION,
        chainId,
        verifyingContract: getAddress(escrowAddress)
    };

    const value = {
        matchId,
        winner: getAddress(winner),
        deadline: BigInt(deadline)
    };

    return signerWallet.signTypedData(domain, SETTLE_TYPES, value);
}

export function assertEscrowConfig() {
    if (simulato() && process.env.NODE_ENV === 'production') {
        throw new Error('DEPOSIT_MODE=simulated non è consentito in produzione');
    }
    if (!simulato()) {
        getEscrowAddress();
        getProvider();
        getSignerWallet();
    }
}

/**
 * Verifica on-chain che il giocatore abbia depositato il proprio NFT in BattleEscrow.
 */
export async function verifyDeposit(battle, player) {
    if (simulato()) return { simulated: true };

    const matchId = toMatchIdBytes32(battle);
    const playerWallet = extractWalletAddress(player).toLowerCase();
    const expectedTokenId = extractTokenId(player);

    const contract = getEscrowReadContract();
    const m = await contract.matches(matchId);

    if (m.player1 === ZeroAddress) {
        throw new ErroreGiocatore('Match non ancora creato su BattleEscrow');
    }

    const player1 = m.player1.toLowerCase();
    const player2 = m.player2.toLowerCase();

    if (player1 === playerWallet) {
        if (BigInt(m.tokenId1) !== expectedTokenId) {
            throw new ErroreGiocatore('Il tokenId depositato non corrisponde alla carta scelta');
        }
        return { role: 'player1', matchId, isLocked: Boolean(m.isLocked) };
    }

    if (player2 === playerWallet) {
        if (!m.isLocked || BigInt(m.tokenId2) !== expectedTokenId) {
            throw new ErroreGiocatore('Completa il deposito su BattleEscrow prima di confermare');
        }
        return { role: 'player2', matchId, isLocked: true };
    }

    throw new ErroreGiocatore('Deposito non trovato su BattleEscrow per questo match');
}

/**
 * Genera la firma EIP-712 e, se AUTO_SETTLE_ON_CHAIN è attivo, invia settle() on-chain col backend signer.
 */
export async function settle(battle, { ttlSeconds = 900 } = {}) {
    if (simulato()) {
        console.log(`[SIMULATO] consegna NFT, battaglia ${battle.id}`);
        return null;
    }

    const matchId = toMatchIdBytes32(battle);
    const winner = extractWinnerAddress(battle);
    const escrowAddress = getEscrowAddress();
    const chainId = getChainId();

    const readContract = getEscrowReadContract();
    const m = await readContract.matches(matchId);
    if (m.player1 === ZeroAddress || !m.isLocked) {
        throw new Error(`Impossibile firmare il settlement: match ${matchId} non è locked su BattleEscrow`);
    }

    const deadline = Math.floor(Date.now() / 1000) + ttlSeconds;
    const signature = await signMatchSettlement({
        escrowAddress,
        chainId,
        matchId,
        winner,
        deadline
    });

    let txHash = null;
    if (autoSettleOnChain()) {
        const writeContract = getEscrowWriteContract();
        const tx = await writeContract.settle(matchId, winner, BigInt(deadline), signature);
        const receipt = await tx.wait();
        txHash = receipt.hash;
        console.log('SETTLE TX CONFIRMED:', { matchId, winner, txHash });
    }

    return {
        escrowAddress,
        chainId,
        matchId,
        winner,
        deadline,
        signature,
        txHash,
        settledOnChain: Boolean(txHash)
    };
}

/**
 * Nel contratto BattleEscrow.sol attuale, cancelMatch() funziona SOLO se il match NON è locked
 * ed è chiamato da player1. Se la partita era già bloccata (isLocked === true), il contratto
 * non prevede un rimborso automatico per entrambi.
 */
export async function refund(battle) {
    if (simulato()) {
        console.log(`[SIMULATO] rimborso NFT, battaglia ${battle.id}`);
        return { mode: 'simulated' };
    }

    const matchId = toMatchIdBytes32(battle);
    const contract = getEscrowReadContract();
    const m = await contract.matches(matchId);

    if (m.player1 === ZeroAddress) {
        return { mode: 'already_empty', matchId };
    }

    if (m.isLocked) {
        throw new Error(
            `Impossibile rimborsare automaticamente il match ${matchId}: è già locked su BattleEscrow (serve estensione del contratto o intervento manuale)`
        );
    }

    return {
        mode: 'manual_cancel_required',
        matchId,
        player1: m.player1,
        tokenId1: m.tokenId1.toString(),
        message: 'Il player1 può annullare il match su MetaMask tramite cancelMatch(matchId)'
    };
}
