import { on } from 'events';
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

        this.pausedRemainingTime = null;
        this.onTimeout = null;
    }


    schedulerTimer(duration) {
        this.startedAt = Date.now();
        this.deadline = this.startedAt + duration;

        this.timer = setTimeout(() => {
            const callback = this.onTimeout;;
            this.stop();
            callback();
        }, duration);

        return this.deadline;
    }


    start(onTimeout) {

        if (typeof onTimeout !== 'function') {
            throw new Error('Callback del timeout non valida');
        }

        this.stop();
        this.onTimeout = onTimeout;

        return this.schedulerTimer(this.duration);
    }

    pause() {
        if (!this.isRunning()) {
            throw new Error('Nessun timer attivo da sospendere');
        }

        const remainingTime = this.getRemainingTime();

        if (remainingTime === 0) {
            throw new Error('Il tempo del turno è già scaduto');
        }

        clearTimeout(this.timer);
        this.timer = null;
        this.startedAt = null;
        this.deadline = null;
        this.pausedRemainingTime = remainingTime;
        
        return this.pausedRemainingTime;
    }

    resume() {
        if(!this.isPaused()) {
            throw new Error('Nessun timer sospeso da riprendere');
        } 
        
        const remainingTime = this.pausedRemainingTime;
        this.pausedRemainingTime = null;
        
        return this.schedulerTimer(remainingTime);
    }


    stop() {

        if (this.timer !== null) {
            clearTimeout(this.timer);
        }

        this.timer = null;
        this.startedAt = null;
        this.deadline = null;
        this.pausedRemainingTime = null;
        this.onTimeout = null;
    }


    getRemainingTime() {

        if (this.isPaused()) {
            return this.pausedRemainingTime;
        }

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

    isPaused() {
        return this.pausedRemainingTime !== null;
    }
}