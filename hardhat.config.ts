import { defineConfig } from "hardhat/config";

export default defineConfig({
  solidity: {
    version: "0.8.28", // <-- Modifica qui
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
});