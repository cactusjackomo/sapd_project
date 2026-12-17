import { BattleConfig } from '../constants/BattleConstants.js';


export default class TurnManager {

    constructor(duration = BattleConfig.TURN_DURATION_MS) {

        if (!Number.isInteger(duration) || duration <= 0) {
            throw new Error('Durata del turno non valida');
        }

        this.duration = duration;
        this.timer = null;
        this.startedAt = null;
        this.deadline = null;
    }


    start(onTimeout) {

        if (typeof onTimeout !== 'function') {
            throw new Error('Callback del timeout non valida');
        }

        this.stop();
        this.startedAt = Date.now();
        this.deadline = this.startedAt + this.duration;

        this.timer = setTimeout(() => {
            this.stop();
            onTimeout();
        }, this.duration);

        return this.deadline;
    }


    stop() {

        if (this.timer !== null) {
            clearTimeout(this.timer);
        }

        this.timer = null;
        this.startedAt = null;
        this.deadline = null;
    }


    getRemainingTime() {

        if (this.deadline === null) {
            return 0;
        }

        return Math.max(
            0,
            this.deadline - Date.now()
        );
    }


    isRunning() {

        return this.timer !== null;
    }
}