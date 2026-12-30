import { useCallback, useEffect, useState } from 'react';
import { BrowserProvider, Contract } from 'ethers';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import {
    getCachedCollection,
    setCachedCollection
} from '../services/collectionCache.js';
import './SelectCard.css';
import BattleCardDetails from './BattleCardDetails';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '');
const CARD_NFT_ADDRESS = import.meta.env.VITE_CARD_NFT_ADDRESS || '';
const PINATA_GATEWAY =
    import.meta.env.VITE_PINATA_GATEWAY ||
    'https://crimson-academic-cockroach-686.mypinata.cloud/ipfs/';

const CHUNK_SIZE = 9000;
const START_BLOCK = 12217790;
const DELAY_MS = 120;

const CARD_NFT_ABI = [
    'function ownerOf(uint256 tokenId) view returns (address)',
    'function tokenURI(uint256 tokenId) view returns (string)',
    'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
];

const IPFS_GATEWAYS = [
    PINATA_GATEWAY.endsWith('/') ? PINATA_GATEWAY : `${PINATA_GATEWAY}/`,
    'https://gateway.pinata.cloud/ipfs/',
    'https://ipfs.io/ipfs/',
    'https://dweb.link/ipfs/'
];

const CLASSE_FAZIONE = {
    brucoli: 'brucoli',
    mensa: 'mensa',
    'corso l': 'corso-l',
    'creatori del gioco': 'creatori',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function extractIpfsPath(uri) {
    if (!uri || !uri.startsWith('ipfs://')) return '';
    return uri.slice('ipfs://'.length).replace(/^ipfs\//, '');
}

function resolveIpfs(uri, gatewayIndex = 0) {
    if (!uri) return '';
    if (uri.startsWith('ipfs://')) {
        const path = extractIpfsPath(uri);
        const gateway = IPFS_GATEWAYS[gatewayIndex] || IPFS_GATEWAYS[0];
        return `${gateway}${path}`;
    }
    return uri;
}

function getAttribute(attributes, traitType) {
    if (!Array.isArray(attributes)) return '';
    const found = attributes.find(
        (attr) => attr?.trait_type?.toLowerCase() === traitType.toLowerCase()
    );
    return found?.value ?? '';
}

function extractWalletFromUser(user) {
    if (!user || typeof user !== 'object') return '';
    return (
        user.walletAddress ||
        user.address ||
        user.wallet ||
        user.ethAddress ||
        ''
    );
}

async function fetchMetadataFromIpfs(rawUri, timeoutMs = 8000) {
    if (!rawUri) return null;
    if (!rawUri.startsWith('ipfs://')) {
        const res = await fetch(rawUri);
        if (!res.ok) throw new Error(`HTTP ${res.status} sui metadati`);
        return await res.json();
    }
    let lastError;
    for (let i = 0; i < IPFS_GATEWAYS.length; i++) {
        const url = resolveIpfs(rawUri, i);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status} da ${url}`);
            return await res.json();
        } catch (err) {
            lastError =
                err?.name === 'AbortError'
                    ? new Error(`Timeout caricamento metadati (${url})`)
                    : err;
        } finally {
            clearTimeout(timer);
        }
    }
    throw lastError || new Error('Impossibile scaricare i metadati IPFS');
}

async function queryChunkWithRetry(contract, filter, from, to, retries = 3) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await contract.queryFilter(filter, from, to);
        } catch (err) {
            const isRpcInternalError =
                err?.code === -32603 ||
                err?.info?.error?.code === -32603 ||
                String(err?.message || '').includes('-32603');
            if (!isRpcInternalError || attempt === retries) throw err;
            await sleep(500 * (attempt + 1));
        }
    }
}

async function queryEventsInChunks(contract, filter, latestBlock, startBlock = START_BLOCK) {
    const allEvents = [];
    const safeStart = Math.max(0, Number(startBlock) || 0);
    for (let from = safeStart; from <= latestBlock; from += CHUNK_SIZE) {
        const to = Math.min(from + CHUNK_SIZE - 1, latestBlock);
        const chunkEvents = await queryChunkWithRetry(contract, filter, from, to);
        allEvents.push(...chunkEvents);
        if (DELAY_MS > 0 && to < latestBlock) await sleep(DELAY_MS);
    }
    return allEvents;
}

function CardImage({ rawImageUri, alt, className }) {
    const [gatewayIdx, setGatewayIdx] = useState(0);
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        setGatewayIdx(0);
        setHidden(false);
    }, [rawImageUri]);

    const src = resolveIpfs(rawImageUri, gatewayIdx);
    if (!src || hidden) return null;

    const handleError = () => {
        if (rawImageUri?.startsWith('ipfs://') && gatewayIdx + 1 < IPFS_GATEWAYS.length) {
            setGatewayIdx((prev) => prev + 1);
        } else {
            setHidden(true);
        }
    };

    return <img src={src} alt={alt} className={className} onError={handleError} />;
}

export default function SelectCard() {
    const { authFetch, logout } = useAuth();
    const navigate = useNavigate();

    const [account, setAccount] = useState(null);
    const [walletAddress, setWalletAddress] = useState('');
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(true);

    const [cards, setCards] = useState([]);
    const [loadingCards, setLoadingCards] = useState(false);
    const [cardsError, setCardsError] = useState('');

    const [catalog, setCatalog] = useState([]);
    const [catalogStatus, setCatalogStatus] = useState('idle');

    const [selectedCard, setSelectedCard] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        setCatalogStatus('loading');
        authFetch(`${API_URL}/api/cards`, { signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) throw new Error('Catalogo non disponibile');
                const data = await res.json();
                if (!controller.signal.aborted) {
                    setCatalog(data.cards);
                    setCatalogStatus('ready');
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setCatalogStatus('error');
            });
        return () => controller.abort();
    }, [authFetch]);

    const findBattleCard = (nft) => {
        const normalize = (value) => String(value ?? '').trim().toLowerCase();
        const matches = catalog.filter(
            (card) =>
                normalize(card.nome) === normalize(nft.name) &&
                normalize(card.tipo) === normalize(nft.tipo)
        );
        return matches.length === 1 ? matches[0] : null;
    };

    useEffect(() => {
        const controller = new AbortController();
        const caricaProfilo = async () => {
            try {
                const res = await authFetch(`${API_URL}/api/auth/me`, {
                    signal: controller.signal
                });
                if (res.status === 401) {
                    logout();
                    return;
                }
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Impossibile caricare il profilo');
                const user = data.user;
                setAccount(user);

                let addr = extractWalletFromUser(user);
                if (!addr && window.ethereum) {
                    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
                    if (Array.isArray(accounts) && accounts.length > 0) addr = accounts[0];
                }
                setWalletAddress(addr || '');
            } catch (err) {
                if (err.name === 'AbortError') return;
                setErrore(
                    err.message === 'Failed to fetch'
                        ? 'Server non raggiungibile. Controlla che il backend sia avviato.'
                        : err.message
                );
            } finally {
                if (!controller.signal.aborted) setCaricamento(false);
            }
        };
        caricaProfilo();
        return () => controller.abort();
    }, [authFetch, logout]);

    useEffect(() => {
        if (!window.ethereum) return;
        const handleAccountsChanged = (accounts) => {
            if (!Array.isArray(accounts) || accounts.length === 0) {
                const fallbackAddr = extractWalletFromUser(account);
                setWalletAddress(fallbackAddr || '');
                return;
            }
            setWalletAddress(accounts[0]);
        };
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        return () => {
            window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        };
    }, [account]);

    const loadOnChainCollection = useCallback(async (force = false, isCancelled = () => false) => {
        if (!walletAddress || !CARD_NFT_ADDRESS || !window.ethereum) {
            setCards([]);
            setCardsError('');
            return;
        }

        const normalizedWallet = String(walletAddress).trim().toLowerCase();
        if (!force) {
            const cached = getCachedCollection(normalizedWallet);
            if (Array.isArray(cached) && cached.length > 0) {
                setCards(cached);
                setCardsError('');
                setLoadingCards(false);
                return;
            }
        }

        setLoadingCards(true);
        setCardsError('');
        try {
            const provider = new BrowserProvider(window.ethereum);
            const contract = new Contract(CARD_NFT_ADDRESS, CARD_NFT_ABI, provider);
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
                if (currentOwner.toLowerCase() !== normalizedWallet) continue;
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
                    personaggio: getAttribute(meta.attributes, 'Personaggio')
                });
            }
            if (!isCancelled()) {
                setCachedCollection(normalizedWallet, ownedCards);
                setCards(ownedCards);
            }
        } catch (err) {
            if (!isCancelled()) setCardsError(err.message || 'Impossibile caricare la collezione NFT.');
        } finally {
            if (!isCancelled()) setLoadingCards(false);
        }
    }, [walletAddress]);

    useEffect(() => {
        if (!walletAddress || !CARD_NFT_ADDRESS || !window.ethereum) {
            setCards([]);
            setCardsError('');
            return;
        }
        let cancelled = false;
        loadOnChainCollection(false, () => cancelled);
        return () => { cancelled = true; };
    }, [walletAddress, loadOnChainCollection]);

    const handleStartMatchmaking = () => {
        if (!selectedCard) return;
        navigate('/loader', {
            state: {
                selectedCard: {
                    ...selectedCard,
                    catalogId: selectedCard.battleCard?._id,
                    walletAddress
                }
            }
        });
    };

    if (caricamento && !account) {
        return (
            <main className="rpg-login">
                <section className="rpg-window"><p className="rpg-testo">Caricamento in corso...</p></section>
            </main>
        );
    }

    if (!account) {
        return (
            <main className="rpg-login">
                <section className="rpg-window"><p className="rpg-error" role="alert">{errore || 'Accesso richiesto'}</p></section>
            </main>
        );
    }

    return (
        <main className="rpg-login select-card">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className="rpg-content rpg-content--ampio rpg-content--selection">
                <header className="rpg-title">
                    <h1 className="rpg-title__main">Friends Battle</h1>
                    <p className="rpg-title__sub">Scegli la tua carta</p>
                </header>

                <section className="rpg-window" aria-label="Selezione Carta">
                    <div className="rpg-window__header">
                        <h2 className="rpg-window__heading">Scegli la tua carta</h2>
                        <div className="rpg-window__actions">
                            {walletAddress && CARD_NFT_ADDRESS && (
                                <button
                                    type="button"
                                    className="rpg-button"
                                    onClick={() => loadOnChainCollection(true)}
                                    disabled={loadingCards}
                                >
                                    Aggiorna
                                </button>
                            )}
                            <button className="rpg-button" onClick={() => navigate('/home')}>
                                Torna al menu
                            </button>
                        </div>
                    </div>

                    {catalogStatus === 'loading' && (
                        <p className="rpg-testo">Caricamento statistiche...</p>
                    )}
                    {catalogStatus === 'error' && (
                        <p className="rpg-error" role="alert">
                            Catalogo non disponibile. Riprova tornando al menu.
                        </p>
                    )}
                    {!CARD_NFT_ADDRESS && (
                        <p className="rpg-error" role="alert">
                            Configura VITE_CARD_NFT_ADDRESS nel file .env del frontend.
                        </p>
                    )}
                    {CARD_NFT_ADDRESS && walletAddress && loadingCards && (
                        <p className="rpg-testo">Caricamento carte dalla blockchain...</p>
                    )}
                    {CARD_NFT_ADDRESS && walletAddress && !loadingCards && cardsError && (
                        <p className="rpg-error" role="alert">{cardsError}</p>
                    )}
                    {!loadingCards && !cardsError && cards.length === 0 && (
                        <p className="rpg-testo rpg-testo--secondario">
                            Non hai ancora nessuna carta. Apri un pacchetto!
                        </p>
                    )}

                    {cards.length > 0 && (
                        <div className="rpg-selection-layout">
                            <ul className="rpg-carte">
                                {cards.map((carta) => {
                                    const classeTipo = carta.tipo.toLowerCase();
                                    const battleCard = findBattleCard(carta);
                                    return (
                                        <li
                                            key={carta.tokenId}
                                            className={`rpg-carta rpg-carta--${CLASSE_FAZIONE[classeTipo] || 'neutra'}`}
                                            onClick={() => setSelectedCard({ ...carta, battleCard })}
                                        >
                                            <CardImage
                                                rawImageUri={carta.rawImageUri}
                                                alt={carta.name}
                                                className="rpg-carta__img"
                                            />
                                            <h3 className="rpg-carta__nome">{carta.name}</h3>
                                            <span className="rpg-carta__hp">ID #{carta.tokenId}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                            {selectedCard && (
                                <div
                                    className="sc-overlay"
                                    onClick={() => setSelectedCard(null)}
                                    onKeyDown={(e) => e.key === 'Escape' && setSelectedCard(null)}
                                >
                                    <div
                                        className="sc-overlay__panel"
                                        role="dialog"
                                        aria-modal="true"
                                        aria-label={selectedCard.name}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            className="sc-overlay__close"
                                            aria-label="Chiudi"
                                            autoFocus
                                            onClick={() => setSelectedCard(null)}
                                        >
                                            ✕
                                        </button>

                                        <div className="sc-overlay__carta">
                                            <CardImage
                                                rawImageUri={selectedCard.rawImageUri}
                                                alt={selectedCard.name}
                                                className="rpg-carta__img"
                                            />
                                        </div>

                                        <div className="sc-overlay__dettagli">
                                            <h3>{selectedCard.name}</h3>
                                            <BattleCardDetails
                                                card={selectedCard.battleCard}
                                                onSelect={handleStartMatchmaking}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
