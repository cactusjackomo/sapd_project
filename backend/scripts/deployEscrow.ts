import { ethers } from "ethers";
import hre from "hardhat";

const CARD_NFT_ADDRESS = "0x5D2415eDF0952E33e31b503C4ce71e1cC63e85cd";

async function main() {
    const signerKey = process.env.SERVER_SIGNER_PRIVATE_KEY;
    if (!signerKey) {
        throw new Error("Imposta SERVER_SIGNER_PRIVATE_KEY prima del deploy");
    }

    const serverSignerAddress = new ethers.Wallet(signerKey).address;

    const rpcUrl = process.env.SEPOLIA_RPC_URL || process.env.RPC_URL;
    const deployerKey = process.env.DEPLOYER_PRIVATE_KEY;
    if (!rpcUrl || !deployerKey) {
        throw new Error("Imposta RPC_URL (o SEPOLIA_RPC_URL) e DEPLOYER_PRIVATE_KEY");
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const deployer = new ethers.Wallet(deployerKey, provider);

    const artifact = await hre.artifacts.readArtifact("BattleEscrow");
    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, deployer);

    const contract = await factory.deploy(CARD_NFT_ADDRESS, serverSignerAddress);
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    console.log("BattleEscrow deployato su Sepolia:", address);
    console.log("serverSigner configurato:", serverSignerAddress);
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
