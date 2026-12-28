import { API_URL } from '../config/api.js';

export async function getCardCatalog(authFetch, signal) {
    const res = await authFetch(`${API_URL}/api/cards`, {
        signal
    });

    if (!res.ok) {
        throw new Error('Catalogo delle carte non disponibile');
    }

    const data = await res.json();

    return data.cards;
}


export function findCatalogCard(nft, catalog) {
    if (!nft || !Array.isArray(catalog)) return null;

    const normalize = (value) =>
        String(value ?? '').trim().toLowerCase();

    const nome = normalize(nft.name);
    const tipo = normalize(nft.tipo);

    if (!nome || !tipo) return null;

    const matches = catalog.filter(
        (card) =>
            normalize(card.nome) === nome &&
            normalize(card.tipo) === tipo
    );

    return matches.length === 1 ? matches[0] : null;
}