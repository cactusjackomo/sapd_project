import { useEffect, useState } from 'react';
import { BrowserProvider, Contract } from 'ethers';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import './Home.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const CARD_NFT_ADDRESS = import.meta.env.VITE_CARD_NFT_ADDRESS || '';

const CARD_NFT_ABI = [
    'function ownerOf(uint256 tokenId) view returns (address)',
    'function tokenURI(uint256 tokenId) view returns (string)',
    'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
];

// Associa il valore di "Tipo" nei metadati alla classe CSS (rpg-carta--xxx).
const CLASSE_FAZIONE = {
    // mensa: 'mensa',
};

function resolveIpfs(uri) {
    if (!uri) return '';
    if (uri.startsWith('ipfs://')) {
        return uri.replace('ipfs://', 'https://ipfs.io/ipfs/');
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

export default function Home() {
    const { authFetch, logout } = useAuth();
    const navigate = useNavigate();

    const [account, setAccount] = useState(null);
    const [walletAddress, setWalletAddress] = useState('');
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(true);

    const [cards, setCards] = useState([]);
    const [loadingCards, setLoadingCards] = useState(false);
    const [cardsError, setCardsError] = useState('');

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

                const filterToUser = contract.filters.Transfer(null, walletAddress);
                const events = await contract.queryFilter(filterToUser, 0, 'latest');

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
                    const metadataUrl = resolveIpfs(rawUri);
                    if (!metadataUrl) continue;

                    const res = await fetch(metadataUrl);
                    if (!res.ok) {
                        throw new Error(`Errore nel caricamento dei metadati per la carta #${tokenId}`);
                    }
                    const meta = await res.json();

                    ownedCards.push({
                        tokenId,
                        name: meta.name ?? `Carta #${tokenId}`,
                        description: meta.description ?? '',
                        image: resolveIpfs(meta.image),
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

    return (
        <main className="rpg-login">
            <div className="rpg-stars" aria-hidden="true" />
            <div className="rpg-skyline" aria-hidden="true" />
            <div className="rpg-scanlines" aria-hidden="true" />

            <div className="rpg-content rpg-content--ampio">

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
                        <section className="rpg-window">
                            <h2 className="rpg-window__heading">Menu Principale</h2>

                            <div className="rpg-menu-grid">
                                <button
                                    className="rpg-button rpg-button--primary"
                                    onClick={() => navigate('/loader')}
                                >
                                    Cerca Partita
                                </button>
                                <button className="rpg-button">
                                    Pacchetti
                                </button>
                                <button className="rpg-button" onClick={logout}>
                                    Logout
                                </button>
                            </div>
                        </section>

                        <section className="rpg-window" aria-label="Collezione Carte">
                            <h2 className="rpg-window__heading">La tua Collezione</h2>

                            {!CARD_NFT_ADDRESS && (
                                <p className="rpg-error" role="alert">
                                    Configura VITE_CARD_NFT_ADDRESS nel file .env del frontend.
                                </p>
                            )}

                            {CARD_NFT_ADDRESS && !walletAddress && (
                                <p className="rpg-testo rpg-testo--secondario">
                                    Nessun indirizzo wallet MetaMask rilevato.
                                </p>
                            )}

                            {CARD_NFT_ADDRESS && walletAddress && loadingCards && (
                                <p className="rpg-testo">Caricamento carte dalla blockchain...</p>
                            )}

                            {CARD_NFT_ADDRESS && walletAddress && !loadingCards && cardsError && (
                                <p className="rpg-error" role="alert">{cardsError}</p>
                            )}

                            {CARD_NFT_ADDRESS && walletAddress && !loadingCards && !cardsError && cards.length === 0 && (
                                <p className="rpg-testo rpg-testo--secondario">
                                    Non hai ancora carte NFT in questo wallet.
                                </p>
                            )}

                            {CARD_NFT_ADDRESS && walletAddress && !loadingCards && !cardsError && cards.length > 0 && (
                                <ul className="rpg-carte">
                                    {cards.map((carta) => {
                                        const classeTipo = carta.tipo.toLowerCase();
                                        return (
                                            <li
                                                key={carta.tokenId}
                                                className={`rpg-carta rpg-carta--${CLASSE_FAZIONE[classeTipo] || 'neutra'}`}
                                            >
                                                {carta.image && (
                                                    <img
                                                        src={carta.image}
                                                        alt={carta.name}
                                                        className="rpg-carta__img"
                                                    />
                                                )}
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