import Battle from './Battle.js';
import BattleSession from './BattleSession.js';
import { BattleState } from './BattleState.js';
import { EventEmitter } from 'node:events';

export default class BattleManager {
    constructor() {
        this.battles = new Map();
        this.playerBattles = new Map();
        this.events = new EventEmitter();
    }

    publishEvent(eventName, eventData) {
        const listeners = this.events.rawListeners(eventName);

        for (const listener of listeners) {
            try {
                listener.call(this.events, eventData);
            } catch (error) {
                console.error(`Errore durante la pubblicazione dell'evento ${eventName}:`, error);
            }
        }
    }

    publishBattleCreated(battle) {
        const eventData = Object.freeze({
            battleId: battle.id,
            playerIds: Object.freeze(
                battle.players.map((player) => player.userId)
            )
        });
        this.publishEvent('battleCreated', eventData);
    }

    getBattleCount() {
        return this.battles.size;
    }

    getPlayerCount() {
        return this.playerBattles.size;
    }

    createBattle(player1, player2) {
        const battle = new Battle(player1, player2);

        for (const player of battle.players) {
            if (this.isPlayerInBattle(player.userId)) {
                throw new Error('Il giocatore è già impegnato in una battaglia');
            }
        }

        const session = new BattleSession(battle);
        this.battles.set(battle.id, session);

        for (const player of battle.players) {
            this.playerBattles.set(String(player.userId), battle.id);
        }

        this.publishBattleCreated(battle);
        return session;
    }

    requireBattle(battleId) {
        const session = this.getBattle(battleId);
        if (session === null) {
            throw new Error('Battaglia non trovata');
        }

        return session;
    }

    isPlayerInBattle(userId) {
        if (userId == null) {
            return false;
        }

        return this.playerBattles.has(String(userId));
    }

    getBattleByPlayer(userId) {
        if (!this.isPlayerInBattle(userId)) {
            return null;
        }

        const battleId = this.playerBattles.get(String(userId));
        return this.getBattle(battleId);
    }

    requireBattleByPlayer(userId) {
        const session = this.getBattleByPlayer(userId);
        if (session === null) {
            throw new Error('Il giocatore non è associato a nessuna battaglia');
        }

        return session;
    }

    confirmDeposit(battleId, userId) {
        const session = this.requireBattle(battleId);
        const battle = session.battle;
        battle.confirmDeposit(userId);
        const player = battle.getPlayer(userId);

        return {
            battleId: battle.id,
            userId: player.userId,
            username: player.username,
            deposited: player.deposited,
            bothDeposited: battle.areBothDeposited(),
            state: battle.state
        };
    }

    startBattle(battleId) {
        const session = this.requireBattle(battleId);
        const result = session.start();

        // Se la battaglia è già in IN_PROGRESS (es. coin toss saltato/istantaneo),
        // assicurati che inizializzazione e timer del turno siano attivi.
        if (session.battle.state === BattleState.IN_PROGRESS) {
            session.markInitializationCompleted?.();
            if (!session.turnManager.isRunning()) {
                session.startTurnTimer();
            }
        }

        return {
            battleId: session.battle.id,
            state: session.battle.state,
            ...result
        };
    }

    executeMove(battleId, userId, moveId, expectedTurnNumber) {
        const session = this.requireBattle(battleId);
        session.battle.getPlayer(userId);

        return session.executeMove(
            userId,
            moveId,
            expectedTurnNumber
        );
    }

    surrender(battleId, userId) {
        const session = this.requireBattle(battleId);
        session.battle.getPlayer(userId);

        return session.surrender(userId);
    }

    disconnectPlayer(battleId, userId) {
        const session = this.requireBattle(battleId);
        session.battle.getPlayer(userId);

        return session.disconnectPlayer(userId);
    }

    reconnectPlayer(battleId, userId) {
        const session = this.requireBattle(battleId);
        session.battle.getPlayer(userId);

        return session.reconnectPlayer(userId);
    }

    isBattleConcluded(battleId) {
        const session = this.requireBattle(battleId);
        return session.battle.isConcluded();
    }

    getBattleResult(battleId) {
        const session = this.requireBattle(battleId);
        return session.battle.getFinalResult();
    }

    cancelBattle(battleId) {
        const session = this.requireBattle(battleId);
        return session.cancel();
    }

    confirmSettlement(battleId) {
        const session = this.requireBattle(battleId);
        return session.battle.confirmSettlement();
    }

    confirmRefund(battleId, userId) {
        const session = this.requireBattle(battleId);
        return session.battle.confirmRefund(userId);
    }

    areRefundsCompleted(battleId) {
        const session = this.requireBattle(battleId);
        return session.battle.areRefundsCompleted();
    }

    canRemoveBattle(battleId) {
        const session = this.requireBattle(battleId);
        return session.battle.canBeRemoved();
    }

    removeBattle(battleId) {
        const session = this.requireBattle(battleId);
        const battle = session.battle;

        if (!battle.canBeRemoved()) {
            throw new Error('La battaglia non può ancora essere rimossa');
        }

        const result = battle.getFinalResult();
        session.stop();

        for (const player of battle.players) {
            const key = String(player.userId);
            if (this.playerBattles.get(key) === battleId) {
                this.playerBattles.delete(key);
            }
        }

        this.battles.delete(battleId);
        return result;
    }

    hasBattle(battleId) {
        return this.battles.has(battleId);
    }

    getBattle(battleId) {
        return this.battles.get(battleId) ?? null;
    }
}
