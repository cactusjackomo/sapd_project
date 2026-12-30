export const BattleState = Object.freeze({
    //Attesa del deposito degli NFT
    WAITING_FOR_DEPOSITS: 'WAITING_FOR_DEPOSITS',

    //Determinazione del primo giocatore
    COIN_TOSS: 'COIN_TOSS',

    //Combattimento in corso
    IN_PROGRESS: 'IN_PROGRESS',

    //Partita temporaneamente sospesa per disconnessione
    PAUSED: 'PAUSED',

    //Combattimento terminato, vincitore determinato
    FINISHED: 'FINISHED',

    //Trasferimento dell'NFT confermato
    SETTLED: 'SETTLED',

    //Partita annullata prima della determinazione del vincitore
    CANCELLED: 'CANCELLED'

});