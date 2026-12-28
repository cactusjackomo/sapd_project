
export const CARD_NFT_ADDRESS =
    import.meta.env.VITE_CARD_NFT_ADDRESS || '';

export const PINATA_GATEWAY =
    import.meta.env.VITE_PINATA_GATEWAY ||
    'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

// Configurazione della ricerca degli eventi blockchain
export const CHUNK_SIZE = 9000;
export const START_BLOCK = 12217790;
export const DELAY_MS = 120;

// Interfaccia dello smart contract NFT
export const CARD_NFT_ABI = [
    'function ownerOf(uint256 tokenId) view returns (address)',
    'function tokenURI(uint256 tokenId) view returns (string)',
    'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
];

// Gateway IPFS disponibili
export const IPFS_GATEWAYS = [
    PINATA_GATEWAY.endsWith('/')
        ? PINATA_GATEWAY
        : `${PINATA_GATEWAY}/`,
    'https://gateway.pinata.cloud/ipfs/',
    'https://ipfs.io/ipfs/',
    'https://dweb.link/ipfs/'
];
