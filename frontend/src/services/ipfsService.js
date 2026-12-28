
import { IPFS_GATEWAYS } from '../config/blockchain.js';

function extractIpfsPath(uri) {
    if (!uri || !uri.startsWith('ipfs://')) return '';

    return uri
        .slice('ipfs://'.length)
        .replace(/^ipfs\//, '');
}

export function resolveIpfs(uri, gatewayIndex = 0) {
    if (!uri) return '';

    if (uri.startsWith('ipfs://')) {
        const path = extractIpfsPath(uri);
        const gateway =
            IPFS_GATEWAYS[gatewayIndex] || IPFS_GATEWAYS[0];

        return `${gateway}${path}`;
    }

    return uri;
}

export async function fetchMetadataFromIpfs(
    rawUri,
    timeoutMs = 8000
) {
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
        const timer = setTimeout(
            () => controller.abort(),
            timeoutMs
        );

        try {
            const res = await fetch(url, {
                signal: controller.signal
            });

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

    throw lastError ||
        new Error('Impossibile scaricare i metadati IPFS');
}
