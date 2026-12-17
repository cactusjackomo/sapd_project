import BattleEngine from './BattleEngine.js';

import TurnManager from './TurnManager.js';

import { BattleState } from './BattleState.js';

import { BattleConfig } from '../constants/BattleConstants.js';


export default class BattleSession {

    constructor(
        battle,
        turnDuration = BattleConfig.TURN_DURATION_MS
    ) {

        this.battle = battle;
        this.engine = new BattleEngine();
        this.turnManager = new TurnManager(turnDuration);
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
        }

        return {
            ...result,
            deadline
        };
    }


    surrender(userId) {
        const result = this.battle.surrender(userId);
        this.turnManager.stop();
        return result;
    }


    getRemainingTime() {
        return this.turnManager.getRemainingTime();
    }


    stop() {
        this.turnManager.stop();
    }
}