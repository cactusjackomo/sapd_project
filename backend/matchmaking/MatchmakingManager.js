import { randomUUID } from 'node:crypto';

export default class MatchmakingManager {
    constructor(battleManager) {
        if (!battleManager) {
            throw new Error('BattleManager mancante');
        }
        
        this.battleManager = battleManager;
        this.queue = new Map();
        this.disposed = false;
        this.battleCreatedListener = (eventData) => {
            this.handleBattleCreated(eventData);
        };

        this.battleManager.events.on('battleCreated', this.battleCreatedListener);
    }

    handleBattleCreated(eventData) {
        for (const userId of eventData.playerIds) {
            this.leaveQueue(userId);
        }
    }

    dispose() {
        if (this.disposed) {
            return;
        }

        this.disposed = true;

        this.battleManager.events.off('battleCreated', this.battleCreatedListener);

        this.queue.clear();
    }

    getQueueSize(){
        return this.queue.size;
    }

    isPlayerInQueue(userId) {
        if(userId == null) {
            return false;
        }

        return this.queue.has(String(userId));
    }

    getQueuedPlayer(userId) {
        if(!this.isPlayerInQueue(userId)) {
            return null;
        }

        return this.queue.get(String(userId));
    }


    validatePlayer(player) {
        if (!player || typeof player !== 'object') {
            throw new Error('Giocatore non valido');
        }

        if (player.userId == null || String(player.userId).trim() === '') {
            throw new Error('Identificativo del giocatore mancante');
        }
        if (typeof player.username !== 'string' || player.username.trim() === '') {
            throw new Error('Username mancante');
        }

        if (typeof player.walletAddress !== 'string' || player.walletAddress.trim() == '') {
            throw new Error('Indirizzo wallet mancante');
        }
        if (player.tokenId == null || String(player.tokenId).trim() === '') {
            throw new Error('NFT non selezionato');
        }
        if (!player.card || typeof player.card !== 'object' || Array.isArray(player.card)) {
            throw new Error('Carta non selezionata');
        }
    }

    joinQueue(player) {

        if (this.disposed) {
            throw new Error('MatchmakingManager dismesso');
        }

        this.validatePlayer(player);
        const userId = String(player.userId);

        if (this.isPlayerInQueue(userId)) {
            throw new Error('Il giocatore è già presente nella coda');
        }

        if (this.battleManager.isPlayerInBattle(userId)) {
            throw new Error('Il giocatore è già impegnato in una battaglia');
        }

            console.log('3 - PRIMA DELLA CLONAZIONE:', {
        personale: player.card.mossaPersonalizzata._id,
        comune: player.card.mossaComune._id
    });

        const queuedPlayer = {
            searchId: randomUUID(),
            userId: userId,
            username: player.username,
            walletAddress: player.walletAddress,
            tokenId: String(player.tokenId),
            card: JSON.parse(JSON.stringify(player.card)),
            joinedAt: new Date()
        };

        console.log('4 - DOPO LA CLONAZIONE:', {
    personale: queuedPlayer.card.mossaPersonalizzata._id,
    comune: queuedPlayer.card.mossaComune._id
});

        this.queue.set(userId, queuedPlayer);

        return queuedPlayer;
    }

    leaveQueue(userId) {
        if (!this.isPlayerInQueue(userId)) {
            return false;
        }

        return this.queue.delete(String(userId));
    }
    
    cancelSearch(userId, searchId) {
        if (typeof searchId !== 'string' || searchId.trim() === '') {
            return false;
        } 
        const queuedPlayer = this.getQueuedPlayer(userId);

        if (queuedPlayer === null) {
            return false;
        }

        if (queuedPlayer.searchId !== searchId) {
            return false;
        }

        return this.leaveQueue(userId);
    }

    removeUnavailablePlayers() {
        const removedPlayers = [];
        for (const userId of this.queue.keys()) {
            if(this.battleManager.isPlayerInBattle(userId)) {
                this.leaveQueue(userId);
                removedPlayers.push(userId);
            }
        }

        return removedPlayers;
    }


    findMatch() {
        const avaiablePlayers = [];

        for (const player of this.queue.values()) {
            if(this.battleManager.isPlayerInBattle(player.userId)) {
                continue;
            }

            avaiablePlayers.push(player);

            if (avaiablePlayers.length === 2) {
                return {
                    player1: avaiablePlayers[0],
                    player2: avaiablePlayers[1]
                };
            }
        }
        return null;
    }

    tryMatch() {
        
         if (this.disposed) {
            throw new Error('MatchmakingManager dismesso');
        }

        this.removeUnavailablePlayers();

        const match = this.findMatch();

        if (match === null) {
            return null;
        }

        const session = this.battleManager.createBattle(
            match.player1,
            match.player2
        );

        this.leaveQueue(match.player1.userId);
        this.leaveQueue(match.player2.userId);

        return session;
    }
}