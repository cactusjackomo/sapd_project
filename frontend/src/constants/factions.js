const CLASSE_FAZIONE = Object.freeze({
    brucoli: 'brucoli',
    mensa: 'mensa',
    'corso l': 'corso-l',
    'creatori del gioco': 'creatori'
});

export function getFactionClass(tipo) {
    const normalized = String(tipo ?? '')
        .trim()
        .toLowerCase();

    if (normalized.startsWith('creatori')) {
        return 'creatori';
    }

    return Object.hasOwn(CLASSE_FAZIONE, normalized)
        ? CLASSE_FAZIONE[normalized]
        : 'neutra';
}
