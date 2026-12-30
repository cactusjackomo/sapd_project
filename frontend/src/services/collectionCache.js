const CACHE_KEY_PREFIX = 'fcf_collection_v1:';
const memoryCache = new Map();

function normalizzaWallet(walletAddress) {
    return String(walletAddress || '').trim().toLowerCase();
}

export function getCachedCollection(walletAddress) {
    const key = normalizzaWallet(walletAddress);
    if (!key) return null;

    if (memoryCache.has(key)) {
        return memoryCache.get(key);
    }

    try {
        const raw = sessionStorage.getItem(`${CACHE_KEY_PREFIX}${key}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed?.cards)) return null;
        memoryCache.set(key, parsed.cards);
        return parsed.cards;
    } catch {
        return null;
    }
}

export function setCachedCollection(walletAddress, cards) {
    const key = normalizzaWallet(walletAddress);
    if (!key) return;

    memoryCache.set(key, cards);
    try {
        sessionStorage.setItem(
            `${CACHE_KEY_PREFIX}${key}`,
            JSON.stringify({ cards, updatedAt: Date.now() })
        );
    } catch {
        // Ignora eventuali limiti di quota storage
    }
}

export function invalidateCollectionCache(walletAddress) {
    const key = normalizzaWallet(walletAddress);
    if (!key) {
        memoryCache.clear();
        return;
    }

    memoryCache.delete(key);
    try {
        sessionStorage.removeItem(`${CACHE_KEY_PREFIX}${key}`);
    } catch {
        // Ignora errori storage
    }
}
