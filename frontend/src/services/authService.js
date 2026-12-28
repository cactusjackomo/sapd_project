
import { API_URL } from '../config/api.js';

const AUTH_URL = `${API_URL}/api/auth`;

async function postJson(endpoint, body) {
    const res = await fetch(`${AUTH_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(body)
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'Accesso non riuscito');
    }

    return data;
}

export function requestNonce(address) {
    return postJson('/wallet/nonce', { address });
}

export function loginWithWallet(address, signature) {
    return postJson('/wallet/login', { address, signature });
}
