import BattleManager from './BattleManager.js';
import MatchmakingManager from '../matchmaking/MatchmakingManager.js';

export const battleManager = new BattleManager();
export const matchmakingManager = new MatchmakingManager(battleManager);