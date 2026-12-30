import 'dotenv/config';
import { Contract, JsonRpcProvider } from 'ethers';

const RPC_URL = process.env.RPC_URL;
const ESCROW_ADDRESS =
    process.env.BATTLE_ESCROW_ADDRESS || '0x76789e97183808643dB791Fa47C0D2f98c57aAE9';
const MATCH_ID =
    process.argv[2] ||
    '0x41bda08ab0b78ddf7ac1c1bc122e5bc256f5d3931353f761f3474cfb3b2ed430';

const ABI = [
    'function matches(bytes32) view returns (address player1, address player2, uint256 tokenId1, uint256 tokenId2, bool isLocked)'
];

const provider = new JsonRpcProvider(RPC_URL);
const escrow = new Contract(ESCROW_ADDRESS, ABI, provider);

const m = await escrow.matches(MATCH_ID);

console.log({
    escrow: ESCROW_ADDRESS,
    matchId: MATCH_ID,
    player1: m.player1,
    player2: m.player2,
    tokenId1: m.tokenId1.toString(),
    tokenId2: m.tokenId2.toString(),
    isLocked: m.isLocked
});
