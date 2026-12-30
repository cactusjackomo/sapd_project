import dotenv from 'dotenv';
import { Contract, JsonRpcProvider, Wallet, getAddress } from 'ethers';

dotenv.config({ path: new URL('../.env', import.meta.url) });

const RPC_URL = process.env.RPC_URL;
const ESCROW_ADDRESS = getAddress(
    process.env.BATTLE_ESCROW_ADDRESS || '0x76789e97183808643dB791Fa47C0D2f98c57aAE9'
);
const CHAIN_ID = Number(process.env.CHAIN_ID || '11155111');
const SIGNER_KEY = process.env.SERVER_SIGNER_PRIVATE_KEY;

const MATCH_ID = process.argv[2];
const WINNER = process.argv[3]; // player1 o player2
const TTL_SECONDS = 900;

if (!MATCH_ID || !WINNER) {
    console.error('Uso: node utils/settleMatch.mjs <matchId> <winnerAddress>');
    process.exit(1);
}

const ABI = [
    'function settle(bytes32 matchId, address winner, uint256 deadline, bytes calldata signature) external',
    'function matches(bytes32) view returns (address player1, address player2, uint256 tokenId1, uint256 tokenId2, bool isLocked)'
];

const provider = new JsonRpcProvider(RPC_URL);
const signer = new Wallet(SIGNER_KEY, provider);
const escrow = new Contract(ESCROW_ADDRESS, ABI, signer);

const m = await escrow.matches(MATCH_ID);
if (!m.isLocked) {
    throw new Error('Il match non è locked');
}

const winnerAddr = getAddress(WINNER);
const deadline = Math.floor(Date.now() / 1000) + TTL_SECONDS;

const domain = {
    name: 'BattleEscrow',
    version: '1',
    chainId: CHAIN_ID,
    verifyingContract: ESCROW_ADDRESS
};

const types = {
    Settle: [
        { name: 'matchId', type: 'bytes32' },
        { name: 'winner', type: 'address' },
        { name: 'deadline', type: 'uint256' }
    ]
};

const value = {
    matchId: MATCH_ID,
    winner: winnerAddr,
    deadline: BigInt(deadline)
};

const signature = await signer.signTypedData(domain, types, value);
console.log({ matchId: MATCH_ID, winner: winnerAddr, deadline, signature });

// Se il wallet del server ha ETH su Sepolia per il gas, invia direttamente:
const tx = await escrow.settle(MATCH_ID, winnerAddr, BigInt(deadline), signature);
console.log('TX SENT:', tx.hash);
const receipt = await tx.wait();
console.log('SETTLED IN BLOCK:', receipt.blockNumber);
