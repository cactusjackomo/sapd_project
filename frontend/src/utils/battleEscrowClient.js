import { BrowserProvider, Contract, ZeroAddress, id, isHexString } from 'ethers';

const SEPOLIA_CHAIN_ID = 11155111;
const SEPOLIA_HEX = '0xaa36a7';

const CARD_NFT_ABI = [
    'function approve(address to, uint256 tokenId) external',
    'function getApproved(uint256 tokenId) view returns (address)',
    'function isApprovedForAll(address owner, address operator) view returns (bool)'
];

const ESCROW_ABI = [
    'function createMatch(bytes32 matchId, address player2, uint256 tokenId1) external',
    'function joinMatch(bytes32 matchId, uint256 tokenId2) external',
    'function cancelMatch(bytes32 matchId) external',
    'function settle(bytes32 matchId, address winner, uint256 deadline, bytes calldata signature) external',
    'function refundMatch(bytes32 matchId) external',
    'function refundTime(bytes32) view returns (uint256)',
    'function matches(bytes32) view returns (address player1, address player2, uint256 tokenId1, uint256 tokenId2, bool isLocked)'
];

export function toMatchIdBytes32(battleIdOrHash) {
    if (typeof battleIdOrHash === 'string' && isHexString(battleIdOrHash, 32)) {
        return battleIdOrHash.toLowerCase();
    }
    return id(String(battleIdOrHash));
}

async function getSepoliaSigner() {
    if (!window.ethereum) {
        throw new Error('MetaMask non rilevato nel browser');
    }

    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (Number(network.chainId) !== SEPOLIA_CHAIN_ID) {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: SEPOLIA_HEX }]
            });
        } catch {
            throw new Error('Passa manualmente MetaMask sulla rete Sepolia');
        }
    }

    return provider.getSigner();
}

function parseTokenId(tokenId) {
    if (tokenId === undefined || tokenId === null) {
        throw new Error('tokenId mancante per il deposito');
    }
    const normalized = String(tokenId).trim();
    if (!normalized || normalized === 'null' || normalized === 'undefined') {
        throw new Error('tokenId non valido per il deposito');
    }
    return BigInt(normalized);
}

export async function getEscrowMatch(matchId, escrowAddress = import.meta.env.VITE_BATTLE_ESCROW_ADDRESS) {
    if (!escrowAddress) {
        throw new Error('Configura VITE_BATTLE_ESCROW_ADDRESS');
    }
    const signer = await getSepoliaSigner();
    const escrow = new Contract(escrowAddress, ESCROW_ABI, signer);
    const matchIdBytes32 = toMatchIdBytes32(matchId);
    const m = await escrow.matches(matchIdBytes32);
    return {
        matchId: matchIdBytes32,
        player1: m.player1,
        player2: m.player2,
        tokenId1: m.tokenId1,
        tokenId2: m.tokenId2,
        isLocked: Boolean(m.isLocked)
    };
}

// Il browser ricorda i match con un deposito, per poter recuperare la carta anche dopo un riavvio
const chiaveDepositi = (wallet) => `escrow-depositi:${wallet.toLowerCase()}`;

function leggiDepositi(wallet) {
    try {
        return JSON.parse(localStorage.getItem(chiaveDepositi(wallet))) || [];
    } catch {
        return [];
    }
}

function salvaDepositi(wallet, lista) {
    try {
        localStorage.setItem(chiaveDepositi(wallet), JSON.stringify(lista.slice(-20)));
    } catch {
        // storage non disponibile: il deposito funziona comunque
    }
}

function ricordaDeposito(wallet, matchId) {
    salvaDepositi(wallet, [...leggiDepositi(wallet).filter((x) => x !== matchId), matchId]);
}

// Match di questo wallet con carte ancora nell'escrow
export async function getDepositiSospesi(wallet, escrowAddress = import.meta.env.VITE_BATTLE_ESCROW_ADDRESS) {
    const ids = leggiDepositi(wallet);
    if (!ids.length || !escrowAddress) return [];

    const signer = await getSepoliaSigner();
    const escrow = new Contract(escrowAddress, ESCROW_ABI, signer);
    const io = wallet.toLowerCase();
    const sospesi = [];

    for (const matchId of ids) {
        const m = await escrow.matches(matchId);
        const player1 = m.player1.toLowerCase();
        if (m.player1 === ZeroAddress || (player1 !== io && m.player2.toLowerCase() !== io)) continue;
        if (!m.isLocked && player1 !== io) continue;

        const sbloccoMs = m.isLocked ? Number(await escrow.refundTime(matchId)) * 1000 : 0;
        sospesi.push({ matchId, isLocked: Boolean(m.isLocked), sbloccoMs });
    }
    return sospesi;
}

export async function recuperaDeposito(wallet, { matchId, isLocked }, escrowAddress = import.meta.env.VITE_BATTLE_ESCROW_ADDRESS) {
    const signer = await getSepoliaSigner();
    if ((await signer.getAddress()).toLowerCase() !== wallet.toLowerCase()) {
        throw new Error('Seleziona in MetaMask lo stesso wallet con cui hai effettuato l\'accesso');
    }
    const escrow = new Contract(escrowAddress, ESCROW_ABI, signer);
    const tx = isLocked ? await escrow.refundMatch(matchId) : await escrow.cancelMatch(matchId);
    await tx.wait();
    salvaDepositi(wallet, leggiDepositi(wallet).filter((x) => x !== matchId));
}

export async function depositCardForBattle({
                                               cardNftAddress = import.meta.env.VITE_CARD_NFT_ADDRESS,
                                               escrowAddress = import.meta.env.VITE_BATTLE_ESCROW_ADDRESS,
                                               matchId,
                                               tokenId,
                                               role, // 'player1' | 'player2'
                                               opponentWallet,
                                               opponentTokenId
                                           }) {
    if (!cardNftAddress || !escrowAddress) {
        throw new Error('Configura VITE_CARD_NFT_ADDRESS e VITE_BATTLE_ESCROW_ADDRESS');
    }

    const signer = await getSepoliaSigner();
    const signerAddress = (await signer.getAddress()).toLowerCase();
    const matchIdBytes32 = toMatchIdBytes32(matchId);
    const tokenIdBig = parseTokenId(tokenId);

    const cardNft = new Contract(cardNftAddress, CARD_NFT_ABI, signer);
    const escrow = new Contract(escrowAddress, ESCROW_ABI, signer);

    // 1. Controlla se la carta è già nell'escrow (es. battle:ready fallito): non ridepositare
    const m = await escrow.matches(matchIdBytes32);
    const exists = m.player1 !== ZeroAddress;
    const sono = (indirizzo) => indirizzo.toLowerCase() === signerAddress;
    const giaDepositata =
        (role === 'player1' && exists && sono(m.player1) && m.tokenId1 === tokenIdBig) ||
        (role === 'player2' && m.isLocked && sono(m.player2) && m.tokenId2 === tokenIdBig);

    if (giaDepositata) {
        ricordaDeposito(signerAddress, matchIdBytes32);
        return { approveTxHash: null, txHash: null, matchId: matchIdBytes32, signerAddress };
    }

    // 2. Controlli prima di spendere gas
    if (role === 'player1') {
        if (exists) throw new Error('Il match è già stato creato su BattleEscrow');
        if (!opponentWallet) throw new Error('Indirizzo wallet avversario mancante');
    } else if (role === 'player2') {
        if (!exists) throw new Error('Match not found: attendi che player1 depositi per primo su MetaMask');
        if (!sono(m.player2)) throw new Error('Il wallet connesso non corrisponde a player2 del match');
        if (m.isLocked) throw new Error('Il match ha già completato entrambi i depositi');
        if (
            m.player1.toLowerCase() !== String(opponentWallet).toLowerCase() ||
            m.tokenId1 !== parseTokenId(opponentTokenId)
        ) {
            throw new Error('La posta depositata dall\'avversario non corrisponde: non depositare');
        }
    } else {
        throw new Error('Ruolo giocatore non valido per il deposito');
    }

    // 3. Approva solo se non è già approvato (singolo token o operator)
    let approveTxHash = null;
    const approvedForAll = await cardNft.isApprovedForAll(signerAddress, escrowAddress);
    if (!approvedForAll) {
        const approved = (await cardNft.getApproved(tokenIdBig)).toLowerCase();
        if (approved !== escrowAddress.toLowerCase()) {
            const approveTx = await cardNft.approve(escrowAddress, tokenIdBig);
            const approveReceipt = await approveTx.wait();
            approveTxHash = approveReceipt.hash;
            console.log('APPROVE TX CONFIRMED:', { txHash: approveTxHash, tokenId: tokenIdBig.toString() });
        }
    }

    // 4. Deposita
    const tx = role === 'player1'
        ? await escrow.createMatch(matchIdBytes32, opponentWallet, tokenIdBig)
        : await escrow.joinMatch(matchIdBytes32, tokenIdBig);
    ricordaDeposito(signerAddress, matchIdBytes32);

    const receipt = await tx.wait();
    return {
        approveTxHash,
        txHash: receipt.hash,
        matchId: matchIdBytes32,
        signerAddress
    };
}

export async function claimBattleRewards({
                                             escrowAddress = import.meta.env.VITE_BATTLE_ESCROW_ADDRESS,
                                             matchId,
                                             winner,
                                             deadline,
                                             signature
                                         }) {
    const targetEscrow = escrowAddress || import.meta.env.VITE_BATTLE_ESCROW_ADDRESS;
    if (!targetEscrow) {
        throw new Error('Configura VITE_BATTLE_ESCROW_ADDRESS');
    }

    const signer = await getSepoliaSigner();
    const escrow = new Contract(targetEscrow, ESCROW_ABI, signer);

    const tx = await escrow.settle(matchId, winner, BigInt(deadline), signature);
    const receipt = await tx.wait();
    return { txHash: receipt.hash };
}
