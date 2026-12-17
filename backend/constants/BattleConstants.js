export const BattleFinishReasons = Object.freeze({

    KNOCKOUT: 'KNOCKOUT',
    SURRENDER: 'SURRENDER',
    TIMEOUT: 'TIMEOUT',
    DISCONNECTION: 'DISCONNECTION'

});

export const BattleConfig = Object.freeze({
    TURN_DURATION_MS: 30000, //30 secondi
    MAX_CONSECUTIVE_TIMEOUTS: 3,
    RECONNECTION_DURATION_MS: 60000,
    TOTAL_RECONNECTION_TIME_MS: 120000
});

export const BattleCancelReasons = Object.freeze({
    DEPOSIT_CANCELLED: 'DEPOSIT_CANCELLED',
    DOUBLE_DISCONNECTION: 'DOUBLE_DISCONNECTION'
});