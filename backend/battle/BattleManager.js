import Battle from './Battle.js';
import BattleSession from './BattleSession.js';


export default class BattleManager {
    constructor(){
        this.battles = new Map();
        this.playerBattles = new Map();
    }

    getBattleCount(){
        return this.battles.size;
    }

    getPlayerCount(){
        return this.playerBattles.size;
    }

    createBattle(player1, player2) {
        const battle = new Battle(player1, player2);

        for(const player of battle.players) {
            if(this.isPlayerInBattle(player.userId)) {
                throw new Error('Il giocatore è già impegnato in una battaglia');
            }
        }

        const session = new BattleSession(battle);
        this.battles.set(battle.id, session);

        for (const player of battle.players) {
            this.playerBattles.set(player.userId, battle.id);
        }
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
        if(userId == null) {
            return false;
        }

        return this.playerBattles.has(String(userId));
    }

    getBattleByPlayer(userId) {
        if(!this.isPlayerInBattle(userId)) {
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

     hasBattle(battleId){
        return this.battles.has(battleId);
    }

    getBattle(battleId) {
        return this.battles.get(battleId) ?? null;
    }
    

}