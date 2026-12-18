import { useEffect, useState } from 'react';
import { BrowserProvider, Contract } from 'ethers';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import './Home.css';
import './Collection.css';
import BattleCardDetails from './BattleCardDetails';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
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

// Associa il valore di "Tipo" nei metadati alla classe CSS (rpg-carta--xxx).
const CLASSE_FAZIONE = {
    brucoli: 'brucoli',
    mensa: 'mensa',
    'corso l' : 'corso-l',
    'creatori del gioco' : 'creatori',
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
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} sui metadati`);
        }
        return await res.json();
    }

    let lastError;
    for (let i = 0; i < IPFS_GATEWAYS.length; i++) {
        const url = resolveIpfs(rawUri, i);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status} da ${url}`);
            }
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

            if (!isRpcInternalError || attempt === retries) {
                throw err;
            }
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
        if (DELAY_MS > 0 && to < latestBlock) {
            await sleep(DELAY_MS);
        }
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

    return (
        <img
            src={src}
            alt={alt}
            className={className}
            onError={handleError}
        />
    );
}

export default function Home({ battleSelection = false }) {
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

    useEffect(() => {
        if (!battleSelection) return;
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
    }, [battleSelection, authFetch]);

    // Associazione provvisoria: i metadati NFT non contengono un ID del catalogo.
    const findBattleCard = (nft) => {
        const normalize = (value) => String(value ?? '').trim().toLowerCase();
        const matches = catalog.filter((card) =>
            normalize(card.nome) === normalize(nft.name) &&
            normalize(card.tipo) === normalize(nft.tipo));
        return matches.length === 1 ? matches[0] : null;
    };

    // 1. Carica profilo utente e determina l'indirizzo del wallet connesso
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
                if (!res.ok) {
                    throw new Error(data.message || 'Impossibile caricare il profilo');
                }

                const user = data.user;
                setAccount(user);

                let addr = extractWalletFromUser(user);
                if (!addr && window.ethereum) {
                    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
                    if (Array.isArray(accounts) && accounts.length > 0) {
                        addr = accounts[0];
                    }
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

    // 2. Aggiorna walletAddress se l'utente cambia account su MetaMask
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

    // 3. Carica gli NFT posseduti dal wallet su CardNFT e scarica i rispettivi JSON
    useEffect(() => {
        if (!walletAddress || !CARD_NFT_ADDRESS || !window.ethereum) {
            setCards([]);
            setCardsError('');
            return;
        }

        let cancelled = false;

        const loadOnChainCollection = async () => {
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
                    if (currentOwner.toLowerCase() !== walletAddress.toLowerCase()) {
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
                        personaggio: getAttribute(meta.attributes, 'Personaggio')
                    });
                }

                if (!cancelled) {
                    setCards(ownedCards);
                }
            } catch (err) {
                if (!cancelled) {
                    setCardsError(err.message || 'Impossibile caricare la collezione NFT.');
                }
            } finally {
                if (!cancelled) {
                    setLoadingCards(false);
                }
            }
        };

        loadOnChainCollection();
        return () => {
            cancelled = true;
        };
    }, [walletAddress]);

    // Carte ottenute dai pacchetti (nella selezione per la battaglia servono solo gli NFT)
    const carteDatabase = battleSelection ? [] : (account?.cartePossedute ?? []);
    const collezioneVuota = cards.length === 0 && carteDatabase.length === 0;

    return (
        <main className="rpg-login">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className={`rpg-content rpg-content--ampio${battleSelection ? ' rpg-content--selection' : ''}`}>

                <header className="rpg-title">
                    <h1 className="rpg-title__main">Friends Battle</h1>
                    <p className="rpg-title__sub">TCG Arena</p>
                </header>

                {caricamento && !account && (
                    <section className="rpg-window">
                        <p className="rpg-testo">Caricamento in corso...</p>
                    </section>
                )}

                {errore && (
                    <section className="rpg-window">
                        <p className="rpg-error" role="alert">{errore}</p>
                    </section>
                )}

                {account && !caricamento && (
                    <>
                        {!battleSelection && <section className="rpg-window">
                            <h2 className="rpg-window__heading">Menu Principale</h2>

                            <div className="rpg-menu-grid">
                                <button
                                    className="rpg-button rpg-button--primary"
                                    onClick={() => navigate('/select-card')}
                                >
                                    Cerca Partita
                                </button>
                                <button className="rpg-button" onClick={() => navigate('/packs')}>
                                    Pacchetti
                                </button>
                                <button className="rpg-button" onClick={logout}>
                                    Logout
                                </button>
                            </div>
                        </section>}
                        <section className="rpg-window" aria-label="Collezione Carte">
                            <h2 className="rpg-window__heading">{battleSelection ? 'Scegli la tua carta' : 'La tua Collezione'}</h2>
                            {battleSelection && <button className="rpg-button" onClick={() => navigate('/home')}>Torna al menu</button>}
                            {battleSelection && catalogStatus === 'loading' && <p className="rpg-testo">Caricamento statistiche...</p>}
                            {battleSelection && catalogStatus === 'error' && <p className="rpg-error" role="alert">Catalogo non disponibile. Riprova tornando al menu.</p>}

                            {battleSelection && !CARD_NFT_ADDRESS && (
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

                            {!loadingCards && !cardsError && collezioneVuota && (
                                <p className="rpg-testo rpg-testo--secondario">
                                    Non hai ancora nessuna carta. Apri un pacchetto!
                                </p>
                            )}

                            {(carteDatabase.length > 0 || cards.length > 0) && (
                                <ul className="rpg-carte">
                                    {/* carte ottenute dai pacchetti */}
                                    {carteDatabase.map((carta, i) => (
                                        <li
                                            key={`pacchetto-${carta._id}-${i}`}
                                            className={`rpg-carta rpg-carta--${CLASSE_FAZIONE[String(carta.tipo).toLowerCase()] || 'neutra'}`}
                                        >
                                            <CardImage
                                                rawImageUri={carta.immagine}
                                                alt={carta.nome}
                                                className="rpg-carta__img"
                                            />
                                            <h3 className="rpg-carta__nome">{carta.nome}</h3>
                                            <p className="rpg-carta__tipo">{carta.tipo}</p>
                                            <span className="rpg-carta__hp">HP {carta.hp}</span>
                                        </li>
                                    ))}

                                    {/* NFT presenti nel wallet */}
                                    {cards.map((carta) => {
                                        const classeTipo = carta.tipo.toLowerCase();
                                        return (
                                            <li
                                                key={carta.tokenId}
                                                className={`rpg-carta rpg-carta--${CLASSE_FAZIONE[classeTipo] || 'neutra'}`}
                                            >
                                                <CardImage
                                                    rawImageUri={carta.rawImageUri}
                                                    alt={carta.name}
                                                    className="rpg-carta__img"
                                                />
                                                <h3 className="rpg-carta__nome">{carta.name}</h3>
                                                {carta.tipo && (
                                                    <p className="rpg-carta__tipo">Tipo: {carta.tipo}</p>
                                                )}
                                                {carta.rarita && (
                                                    <p className="rpg-carta__tipo">Rarità: {carta.rarita}</p>
                                                )}
                                                {carta.personaggio && (
                                                    <p className="rpg-carta__tipo">
                                                        Personaggio: {carta.personaggio}
                                                    </p>
                                                )}
                                                <span className="rpg-carta__hp">ID #{carta.tokenId}</span>
                                                {battleSelection && catalogStatus === 'ready' && (
                                                    <BattleCardDetails card={findBattleCard(carta)} onSelect={() => navigate('/loader', {
                                                        state: { selectedCard: { ...carta, catalogId: findBattleCard(carta)._id } }
                                                    })} />
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}