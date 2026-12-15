import { useEffect, useState } from "react";
import { BrowserProvider, Contract } from "ethers";

const CARD_NFT_ABI = [
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function tokenURI(uint256 tokenId) view returns (string)",
    "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
];

const CHUNK_SIZE = 9000;
const START_BLOCK = 0; // Opzionale: inserisci il blocco di deploy per velocizzare

function resolveIpfs(uri) {
    if (!uri) return "";
    if (uri.startsWith("ipfs://")) {
        return uri.replace("ipfs://", "https://ipfs.io/ipfs/");
    }
    return uri;
}

function getAttribute(attributes, traitType) {
    if (!Array.isArray(attributes)) return "";
    const found = attributes.find(
        (attr) => attr.trait_type?.toLowerCase() === traitType.toLowerCase()
    );
    return found?.value ?? "";
}

async function queryEventsInChunks(contract, filter, latestBlock, startBlock = 0) {
    const allEvents = [];
    for (let from = startBlock; from <= latestBlock; from += CHUNK_SIZE) {
        const to = Math.min(from + CHUNK_SIZE - 1, latestBlock);
        const chunkEvents = await contract.queryFilter(filter, from, to);
        allEvents.push(...chunkEvents);
    }
    return allEvents;
}

export default function CollectionSection({ walletAddress, contractAddress }) {
    const [cards, setCards] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!walletAddress || !contractAddress || !window.ethereum) {
            setCards([]);
            return;
        }

        let cancelled = false;

        async function loadCards() {
            setLoading(true);
            setError("");

            try {
                const provider = new BrowserProvider(window.ethereum);
                const contract = new Contract(contractAddress, CARD_NFT_ABI, provider);

                const latestBlock = await provider.getBlockNumber();
                const filterToUser = contract.filters.Transfer(null, walletAddress);
                const events = await queryEventsInChunks(
                    contract,
                    filterToUser,
                    latestBlock,
                    START_BLOCK
                );

                const candidateIds = [
                    ...new Set(events.map((ev) => ev.args.tokenId.toString()))
                ];

                const ownedCards = [];

                for (const tokenId of candidateIds) {
                    const currentOwner = await contract.ownerOf(tokenId);
                    if (currentOwner.toLowerCase() !== walletAddress.toLowerCase()) {
                        continue;
                    }

                    const rawTokenUri = await contract.tokenURI(tokenId);
                    const metadataUrl = resolveIpfs(rawTokenUri);

                    const res = await fetch(metadataUrl);
                    if (!res.ok) {
                        throw new Error(`Errore nel caricamento metadati per token #${tokenId}`);
                    }
                    const meta = await res.json();

                    ownedCards.push({
                        tokenId,
                        name: meta.name ?? `Carta #${tokenId}`,
                        description: meta.description ?? "",
                        image: resolveIpfs(meta.image),
                        tipo: getAttribute(meta.attributes, "Tipo"),
                        rarita: getAttribute(meta.attributes, "Rarità"),
                        personaggio: getAttribute(meta.attributes, "Personaggio"),
                        attributes: meta.attributes ?? []
                    });
                }

                if (!cancelled) {
                    setCards(ownedCards);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Impossibile recuperare le carte on-chain.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadCards();
        return () => {
            cancelled = true;
        };
    }, [walletAddress, contractAddress]);

    return (
        <section className="rpg-window">
            <h2 className="rpg-window__heading">La tua Collezione</h2>

            {!walletAddress && (
                <p className="rpg-testo rpg-testo--secondario">
                    Collega il wallet MetaMask per vedere le tue carte NFT.
                </p>
            )}

            {walletAddress && loading && (
                <p className="rpg-testo">Caricamento carte dalla blockchain...</p>
            )}

            {walletAddress && !loading && error && (
                <p className="rpg-error" role="alert">{error}</p>
            )}

            {walletAddress && !loading && !error && cards.length === 0 && (
                <p className="rpg-testo rpg-testo--secondario">
                    Non hai ancora carte NFT in questo wallet.
                </p>
            )}

            {walletAddress && !loading && !error && cards.length > 0 && (
                <ul className="rpg-carte">
                    {cards.map((card) => (
                        <li key={card.tokenId} className="rpg-carta rpg-carta--neutra">
                            {card.image && (
                                <img
                                    src={card.image}
                                    alt={card.name}
                                    className="rpg-carta__img"
                                />
                            )}
                            <h3 className="rpg-carta__nome">{card.name}</h3>
                            {card.tipo && <p className="rpg-carta__tipo">Tipo: {card.tipo}</p>}
                            {card.rarita && <p className="rpg-carta__tipo">Rarità: {card.rarita}</p>}
                            {card.personaggio && (
                                <p className="rpg-carta__tipo">Personaggio: {card.personaggio}</p>
                            )}
                            <span className="rpg-carta__hp">#{card.tokenId}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}