import Battle from "../src/domain/battle/Battle.js";
import BattleCard from "../src/domain/battle/BattleCard.js";
import BattleEngine from "../src/domain/battle/BattleEngine.js";

const card1 = new BattleCard({
    id: 1,
    name: "Studente di Informatica",
    hp: 100,
    attack: 20,
    defense: 10,
    speed: 15
});

const card2 = new BattleCard({
    id: 2,
    name: "Studente di Ingegneria",
    hp: 100,
    attack: 15,
    defense: 12,
    speed: 10
});

