export const BattleFinishReasons = Object.freeze({

    KNOCKOUT: 'KNOCKOUT',
    SURRENDER: 'SURRENDER',
    TIMEOUT: 'TIMEOUT',
    DISCONNECTION: 'DISCONNECTION'

});

export const BattleConfig = Object.freeze({
    TURN_DURATION_MS: 30000, //30 secondi
    MAX_CONSECUTIVE_TIMEOUTS: 3,
    RECONNECTION_DURATION_MS: 60000
});