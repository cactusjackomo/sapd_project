import ErroreGiocatore from '../utils/ErroreGiocatore.js';

// Le variabili d'ambiente si leggono al momento dell'uso, non all'avvio del modulo
export const simulato = () => process.env.DEPOSIT_MODE === 'simulated';

export function assertEscrowConfig() {
    if (simulato() && process.env.NODE_ENV === 'production') {
        throw new Error('DEPOSIT_MODE=simulated non è consentito in produzione');
    }
    if (!simulato()) {
        console.warn('DEPOSIT_MODE non impostato: le battaglie non potranno partire (serve l\'escrow)');
    }
}

// Verifica che il giocatore abbia depositato l'NFT nel contratto
export async function verifyDeposit() {
    if (simulato()) return;
    throw new ErroreGiocatore('Deposito on-chain non ancora disponibile');
}

// Il vincitore riceve l'NFT del perdente
export async function settle(battle) {
    if (simulato()) {
        console.log(`[SIMULATO] consegna NFT, battaglia ${battle.id}`);
        return;
    }
    throw new Error('Escrow non collegato');
}

// Le carte depositate tornano ai proprietari
export async function refund(battle) {
    if (simulato()) {
        console.log(`[SIMULATO] rimborso NFT, battaglia ${battle.id}`);
        return;
    }
    throw new Error('Escrow non collegato');
}