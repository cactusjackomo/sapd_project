import { BattleConfig } from '../constants/BattleConstants.js';


export default class ReconnectionManager {
    constructor(
        duration = BattleConfig.RECONNECTION_DURATION_MS
    ) {

        if (!Number.isInteger(duration) || duration <= 0) {
            throw new Error(
                'Durata della riconnessione non valida'
            );
        }

        this.duration = duration;
        this.timers = new Map();
    }


    start(userId, onTimeout, duration = this.duration) {

        if (userId == null) {
            throw new Error(
                'Identificativo del giocatore mancante'
            );
        }

        if (typeof onTimeout !== 'function') {
            throw new Error(
                'Callback della riconnessione non valida'
            );
        }

        if (!Number.isInteger(duration) || duration <= 0 || duration > this.duration) {
            throw new Error('Durata del timer di riconnessione non valida');
        }

        const playerId = String(userId);

        if (this.timers.has(playerId)) {
            return this.timers.get(playerId).deadline;
        }

        const deadline = Date.now() + duration;
        const entry = {
            timer: null,
            deadline,
            duration
        };

        entry.timer = setTimeout(() => {

            if (this.timers.get(playerId) !== entry) {
                return;
            }

            this.timers.delete(playerId);
            onTimeout(playerId, entry.duration);

        }, duration);

        this.timers.set(playerId, entry);

        return deadline;
    }


    stop(userId) {

        const playerId = String(userId);
        const entry = this.timers.get(playerId);

        if (!entry) {
            return false;
        }

        clearTimeout(entry.timer);
        this.timers.delete(playerId);

        return true;
    }


    stopAll() {

        for (const entry of this.timers.values()) {
            clearTimeout(entry.timer);
        }

        this.timers.clear();
    }


    hasActiveTimer(userId) {
        return this.timers.has(String(userId));
    }


    getDeadline(userId) {
        const entry = this.timers.get(String(userId));

        return entry ? entry.deadline : null;
    }


    getRemainingTime(userId) {

        const deadline = this.getDeadline(userId);

        if (deadline === null) {
            return 0;
        }

        return Math.max(
            0,
            deadline - Date.now()
        );
    }


    isExpired(userId) {

        const deadline = this.getDeadline(userId);

        return deadline !== null &&
            Date.now() >= deadline;
    }

    getDuration(userId) {
        const entry = this.timers.get(String(userId));

        return entry ? entry.duration : null;
    }

}