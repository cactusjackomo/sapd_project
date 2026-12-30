import BattleEngine from './BattleEngine.js';
import TurnManager from './TurnManager.js';
import { BattleState } from './BattleState.js';
import { BattleConfig, BattleFinishReasons, BattleCancelReasons } from '../constants/BattleConstants.js';
import ReconnectionManager from './ReconnectionManager.js';

export default class BattleSession {

    constructor(
        battle,
        turnDuration = BattleConfig.TURN_DURATION_MS,
        reconnectionDuration = BattleConfig.RECONNECTION_DURATION_MS
    ) {
        this.battle = battle;
        this.engine = new BattleEngine();
        this.turnManager = new TurnManager(turnDuration);
        this.reconnectionManager = new ReconnectionManager(reconnectionDuration);
        this.onEvent = null; // chi ascolta gli eventi nati dai timer (turno scaduto, riconnessione scaduta)
        this.coinTossTimer = null;
        this.initializationCompleted = false;
    }

    markInitializationCompleted() {
        this.initializationCompleted = true;
    }

    start() {
        const coinResult = this.battle.tossCoin();

        this.coinTossTimer = setTimeout(() => {
            this.coinTossTimer = null;

            if (this.battle.state !== BattleState.COIN_TOSS) {
                return;
            }

            const result = this.battle.startBattle();
            this.initializationCompleted = true;
            const deadline = this.startTurnTimer();

            this.emitEvent('battleStarted', {
                ...result,
                deadline
            });
        }, BattleConfig.COIN_TOSS_DURATION_MS);

        return {
            ...coinResult,
            deadline: null
        };
    }

    startTurnTimer() {
        if (this.battle.state !== BattleState.IN_PROGRESS) {
            return null;
        }

        const expectedTurnNumber = this.battle.turnNumber;

        return this.turnManager.start(() => {
            const result = this.handleTimeout(expectedTurnNumber);
            if (result !== null) {
                this.emitEvent('timeout', result);
            }
        });
    }

    executeMove(userId, moveId, expectedTurnNumber) {
        if (!this.initializationCompleted) {
            throw new Error(
                'La fase iniziale della battaglia non è ancora terminata'
            );
        }

        if (this.battle.state !== BattleState.IN_PROGRESS) {
            throw new Error('La battaglia non è in corso');
        }

        if (this.battle.turnNumber !== expectedTurnNumber) {
            throw new Error('Il turno non è più valido');
        }

        if (
            !this.turnManager.isRunning() ||
            this.turnManager.getRemainingTime() === 0
        ) {
            throw new Error('Il tempo del turno è scaduto');
        }

        const result = this.engine.executeMove(
            this.battle,
            userId,
            moveId
        );

        this.turnManager.stop();

        let deadline = null;

        if (this.battle.state === BattleState.IN_PROGRESS) {
            deadline = this.startTurnTimer();
        } else {
            this.stop();
        }

        return {
            ...result,
            deadline
        };
    }

    handleTimeout(expectedTurnNumber) {
        const result = this.engine.handleTimeout(
            this.battle,
            expectedTurnNumber
        );

        if (result === null) {
            return null;
        }

        this.turnManager.stop();

        let deadline = null;

        if (this.battle.state === BattleState.IN_PROGRESS) {
            deadline = this.startTurnTimer();
        } else {
            this.stop();
        }

        return {
            ...result,
            deadline
        };
    }

    surrender(userId) {
        if (!this.initializationCompleted) {
            throw new Error(
                'La fase iniziale della battaglia non è ancora terminata'
            );
        }

        if (
            this.battle.state !== BattleState.IN_PROGRESS &&
            this.battle.state !== BattleState.PAUSED
        ) {
            throw new Error('Non è possibile arrendersi in questo momento');
        }

        const player = this.battle.getPlayer(userId);
        if (this.battle.state === BattleState.PAUSED) {
            const battleResult = this.processExpiredReconnections();

            if (battleResult !== null) {
                return battleResult;
            }
        }

        if (!player.connected) {
            throw new Error('Un giocatore disconnesso non può arrendersi');
        }

        const result = this.battle.surrender(userId);
        this.stop();
        return result;
    }

    cancel() {
        const result = this.battle.cancel(
            BattleCancelReasons.DEPOSIT_CANCELLED
        );

        this.stop();

        return result;
    }

    getRemainingTime() {
        return this.turnManager.getRemainingTime();
    }

    stop() {
        if (this.coinTossTimer !== null) {
            clearTimeout(this.coinTossTimer);
            this.coinTossTimer = null;
        }

        this.turnManager.stop();
        this.reconnectionManager.stopAll();
    }

    emitEvent(type, data) {
        try {
            this.onEvent?.(type, data);
        } catch (error) {
            console.error('Errore nella notifica dell\'evento:', error.message);
        }
    }

    disconnectPlayer(userId) {
        if (
            this.battle.state !== BattleState.IN_PROGRESS &&
            this.battle.state !== BattleState.PAUSED
        ) {
            throw new Error('La battaglia non può essere sospesa');
        }

        const player = this.battle.getPlayer(userId);

        if (this.battle.state === BattleState.PAUSED) {
            const battleResult = this.processExpiredReconnections();

            if (battleResult !== null) {
                return battleResult;
            }
        }

        if (!player.connected) {
            return null;
        }

        if (this.battle.state === BattleState.IN_PROGRESS) {
            if (this.turnManager.getRemainingTime() === 0) {
                this.handleTimeout(this.battle.turnNumber);

                if (
                    this.battle.state !== BattleState.IN_PROGRESS
                ) {
                    return null;
                }
            }

            this.turnManager.pause();
        }

        const result = this.battle.disconnectPlayer(
            player.userId
        );

        const duration = Math.min(
            this.battle.getReconnectionDuration(player.userId),
            this.reconnectionManager.duration
        );

        if (duration === 0) {
            return this.handleDisconnectionTimeout(player.userId, 0);
        }

        const reconnectionDeadline =
            this.reconnectionManager.start(
                player.userId,
                (disconnectedPlayerId, expiredDuration) => {
                    const result = this.handleDisconnectionTimeout(
                        disconnectedPlayerId,
                        expiredDuration
                    );
                    if (result !== null) {
                        this.emitEvent('reconnectionExpired', result);
                    }
                },
                duration
            );

        return {
            ...result,
            remainingTurnTime: this.turnManager.getRemainingTime(),
            remainingReconnectionTime: player.remainingReconnectionTime,
            reconnectionDuration: duration,
            reconnectionDeadline
        };
    }

    reconnectPlayer(userId) {
        if (this.battle.state !== BattleState.PAUSED) {
            throw new Error(
                'La battaglia non è sospesa'
            );
        }

        const player = this.battle.getPlayer(userId);
        this.processExpiredReconnections();

        if (player.reconnectionExpired) {
            throw new Error(
                'Tempo di riconnessione scaduto'
            );
        }

        if (this.battle.state !== BattleState.PAUSED) {
            throw new Error(
                'La battaglia è terminata'
            );
        }

        if (player.connected) {
            return null;
        }

        if (!this.reconnectionManager.hasActiveTimer(player.userId)) {
            throw new Error(
                'Timer di riconnessione non disponibile'
            );
        }

        const duration = this.reconnectionManager.getDuration(player.userId);
        const remainingTime = this.reconnectionManager.getRemainingTime(player.userId);

        if (remainingTime === 0) {
            this.handleDisconnectionTimeout(player.userId, duration);
            throw new Error(
                'Tempo di riconnessione scaduto'
            );
        }

        const elapsedTime = Math.max(0, duration - remainingTime);
        const result = this.battle.reconnectPlayer(
            player.userId
        );

        this.battle.consumeReconnectionTime(player.userId, elapsedTime);
        this.reconnectionManager.stop(player.userId);

        const battleResult =
            this.resolveDisconnectionOutcome();

        let deadline = null;

        if (result.resumed && this.battle.state === BattleState.IN_PROGRESS) {
            deadline = this.turnManager.resume();
        }

        return {
            ...result,
            state: this.battle.state,
            elapsedReconnectionTime: elapsedTime,
            remainingReconnectionTime: player.remainingReconnectionTime,
            remainingTurnTime: this.turnManager.getRemainingTime(),
            deadline,
            battleResult
        };
    }

    // Gestisce la mancata riconnessione entro il tempo consentito
    handleDisconnectionTimeout(userId, duration) {
        if (this.battle.state !== BattleState.PAUSED) {
            return null;
        }

        const player = this.battle.getPlayer(userId);

        if (player.connected || player.reconnectionExpired) {
            return null;
        }

        this.battle.consumeReconnectionTime(player.userId, duration);

        player.reconnectionExpired = true;
        this.reconnectionManager.stop(player.userId);

        return this.resolveDisconnectionOutcome();
    }

    resolveDisconnectionOutcome() {
        if (this.battle.state !== BattleState.PAUSED) {
            return null;
        }

        const expiredPlayers = this.battle.players.filter(player => player.reconnectionExpired);

        if (expiredPlayers.length === 0) {
            return null;
        }

        if (expiredPlayers.length === 2) {
            const result = this.battle.cancel(BattleCancelReasons.DOUBLE_DISCONNECTION);
            this.stop();

            return result;
        }

        const expiredPlayer = expiredPlayers[0];
        const opponent = this.battle.getOpponent(
            expiredPlayer.userId
        );

        if (!opponent.connected) {
            return null;
        }

        const result = this.battle.finish(
            opponent.userId,
            BattleFinishReasons.DISCONNECTION
        );

        this.stop();

        return result;
    }

    processExpiredReconnections() {
        if (this.battle.state !== BattleState.PAUSED) {
            return null;
        }

        for (const player of this.battle.players) {
            if (
                !player.connected &&
                !player.reconnectionExpired &&
                this.reconnectionManager.isExpired(player.userId)
            ) {
                const duration = this.reconnectionManager.getDuration(player.userId);
                const result = this.handleDisconnectionTimeout(player.userId, duration);

                if (result !== null) {
                    return result;
                }
            }
        }

        return null;
    }
}
