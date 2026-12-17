import BattleEngine from './BattleEngine.js';
import TurnManager from './TurnManager.js';
import { BattleState } from './BattleState.js';
import { BattleConfig, BattleFinishReasons } from '../constants/BattleConstants.js';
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
    }


    start() {

        const coinResult = this.battle.tossCoin();
        const deadline = this.startTurnTimer();
        return {
            ...coinResult,
            deadline
        };
    }


    startTurnTimer() {

        if (this.battle.state !== BattleState.IN_PROGRESS) {
            return null;
        }

        const expectedTurnNumber = this.battle.turnNumber;
        return this.turnManager.start(() => {

            this.handleTimeout(expectedTurnNumber);

        });
    }


    executeMove(userId, moveId, expectedTurnNumber) {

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
        const result = this.battle.surrender(userId);
        this.stop();
        return result;
    }


    getRemainingTime() {
        return this.turnManager.getRemainingTime();
    }


    stop() {
        this.turnManager.stop();
        this.reconnectionManager.stopAll();
    }

    disconnectPlayer(userId) {

    if (
        this.battle.state !== BattleState.IN_PROGRESS &&
        this.battle.state !== BattleState.PAUSED
    ) {
        throw new Error(
            'La battaglia non può essere sospesa'
        );
    }

    const player = this.battle.getPlayer(userId);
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

    const reconnectionDeadline =
        this.reconnectionManager.start(
            player.userId,
            (disconnectedPlayerId) => {

                this.handleDisconnectionTimeout(
                    disconnectedPlayerId
                );
            }
        );

    return {
        ...result,
        remainingTurnTime:
            this.turnManager.getRemainingTime(),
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

    if (player.connected) {

        return null;
    }

    if (
        !this.reconnectionManager.hasActiveTimer(
            player.userId
        )
    ) {

        throw new Error(
            'Timer di riconnessione non disponibile'
        );
    }

    if (
        this.reconnectionManager.isExpired(
            player.userId
        )
    ) {

        this.handleDisconnectionTimeout(
            player.userId
        );

        throw new Error(
            'Tempo di riconnessione scaduto'
        );
    }

    const result = this.battle.reconnectPlayer(
        player.userId
    );

    this.reconnectionManager.stop(player.userId);
    let deadline = null;
    if (result.resumed) {

        deadline = this.turnManager.resume();
    }

    return {
        ...result,
        remainingTurnTime:
            this.turnManager.getRemainingTime(),
        deadline
    };
}

//Gestisce la mancata riconnessione entro il tempo consentito
handleDisconnectionTimeout(userId) {

    if (this.battle.state !== BattleState.PAUSED) {
        return null;
    }

    const player = this.battle.getPlayer(userId);

    if (player.connected) {
        return null;
    }

    const opponent = this.battle.getOpponent(
        player.userId
    );

    const result = this.battle.finish(
        opponent.userId,
        BattleFinishReasons.DISCONNECTION
    );

    this.stop();

    return result;
}



    
}