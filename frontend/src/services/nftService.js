import { BrowserProvider, Contract } from 'ethers';

import {
    CARD_NFT_ADDRESS,
    CARD_NFT_ABI,
    CHUNK_SIZE,
    START_BLOCK,
    DELAY_MS
} from '../config/blockchain.js';

import { fetchMetadataFromIpfs } from './ipfsService.js';

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

function getAttribute(attributes, traitType) {
    if (!Array.isArray(attributes)) return '';

    const found = attributes.find(
        (attr) =>
            attr?.trait_type?.toLowerCase() ===
            traitType.toLowerCase()
    );

    return found?.value ?? '';
}

async function queryChunkWithRetry(
    contract, filter, from, to, retries = 3
) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await contract.queryFilter(filter, from, to);
        } catch (err) {
            const isRpcInternalError =
                err?.code === -32603 ||
                err?.info?.error?.code === -32603 ||
                String(err?.message || '').includes('-32603');

            if (!isRpcInternalError || attempt === retries) {
                throw err;
            }

            await sleep(500 * (attempt + 1));
        }
    }
}

async function queryEventsInChunks(
    contract, filter, latestBlock, startBlock = START_BLOCK
) {
    const allEvents = [];
    const safeStart = Math.max(0, Number(startBlock) || 0);

    for (
        let from = safeStart;
        from <= latestBlock;
        from += CHUNK_SIZE
    ) {
        const to = Math.min(
            from + CHUNK_SIZE - 1,
            latestBlock
        );

        const chunkEvents = await queryChunkWithRetry(
            contract, filter, from, to
        );

        allEvents.push(...chunkEvents);

        if (DELAY_MS > 0 && to < latestBlock) {
            await sleep(DELAY_MS);
        }
    }

    return allEvents;
}

export async function getOwnedCards(walletAddress) {
    if (!walletAddress) {
        throw new Error('Indirizzo wallet mancante');
    }

    if (!CARD_NFT_ADDRESS) {
        throw new Error('Smart contract NFT non configurato');
    }

    if (!window.ethereum) {
        throw new Error('MetaMask non disponibile');
    }

    const provider = new BrowserProvider(window.ethereum);

    const contract = new Contract(
        CARD_NFT_ADDRESS,
        CARD_NFT_ABI,
        provider
    );

    const latestBlock = await provider.getBlockNumber();

    const filterToUser = contract.filters.Transfer(
        null,
        walletAddress
    );

    const events = await queryEventsInChunks(
        contract,
        filterToUser,
        latestBlock
    );

    const candidateIds = [
        ...new Set(
            events.map((ev) => ev.args.tokenId.toString())
        )
    ];

    const ownedCards = [];

    for (const tokenId of candidateIds) {
        const currentOwner = await contract.ownerOf(tokenId);

        if (
            currentOwner.toLowerCase() !==
            walletAddress.toLowerCase()
        ) {
            continue;
        }

        const rawUri = await contract.tokenURI(tokenId);
        const meta = await fetchMetadataFromIpfs(rawUri);

        if (!meta) continue;

        ownedCards.push({
            tokenId,
            name: meta.name ?? `Carta #${tokenId}`,
            description: meta.description ?? '',
            rawImageUri: meta.image ?? '',
            tipo: getAttribute(meta.attributes, 'Tipo'),
            rarita: getAttribute(meta.attributes, 'Rarità'),
            personaggio: getAttribute(
                meta.attributes,
                'Personaggio'
            )
        });
    }

    console.log('[NFT] Numero carte possedute:', ownedCards.length);
    console.table(ownedCards);

    return ownedCards;
}

export function watchCollection(walletAddress, onChange) {
    if (!walletAddress || !CARD_NFT_ADDRESS || !window.ethereum) {
        return () => {};
    }

    const provider = new BrowserProvider(window.ethereum);
    const contract = new Contract(CARD_NFT_ADDRESS, CARD_NFT_ABI, provider);

    const filtri = [
        contract.filters.Transfer(walletAddress, null), // carte in uscita
        contract.filters.Transfer(null, walletAddress)  // carte in entrata
    ];
    const attivi = filtri.map((filtro) => contract.on(filtro, onChange));

    return () => {
        Promise.allSettled(attivi)
            .then(() => Promise.all(filtri.map((filtro) => contract.off(filtro, onChange))))
            .catch(console.error);
    };
}
