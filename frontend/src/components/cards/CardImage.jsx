
import { useEffect, useState } from 'react';

import { IPFS_GATEWAYS } from '../../config/blockchain.js';
import { resolveIpfs } from '../../services/ipfsService.js';

export default function CardImage({
    rawImageUri,
    alt,
    className
}) {
    const [gatewayIdx, setGatewayIdx] = useState(0);
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        setGatewayIdx(0);
        setHidden(false);
    }, [rawImageUri]);

    const src = resolveIpfs(rawImageUri, gatewayIdx);

    if (!src || hidden) return null;

    const handleError = () => {
        if (
            rawImageUri?.startsWith('ipfs://') &&
            gatewayIdx + 1 < IPFS_GATEWAYS.length
        ) {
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
