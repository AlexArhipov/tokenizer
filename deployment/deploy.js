// Deployment script for Token42.
//
//   Local (in-memory chain):  npx hardhat run deployment/deploy.js
//   BNB Smart Chain Testnet:  npx hardhat run deployment/deploy.js --network bscTestnet
//
// The script prints everything needed to fill in the README: contract address,
// deployer, network, transaction hash and the block explorer links.
import { network } from "hardhat";

// Block explorer base URLs, keyed by chain id, used to build the links printed at the end.
const EXPLORERS = {
  97: "https://testnet.bscscan.com",
  56: "https://bscscan.com",
};

async function main() {
  // getOrCreate() honours the --network flag passed on the command line.
  const connection = await network.getOrCreate();
  const { ethers, networkName } = connection;

  const [deployer] = await ethers.getSigners();
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("Network      :", networkName, `(chain id ${chainId})`);
  console.log("Deployer     :", deployer.address);
  console.log("Balance      :", ethers.formatEther(balance), "native coin");

  // A deployment costs gas. Failing early with a clear message beats an opaque
  // "insufficient funds" error coming back from the RPC node.
  if (balance === 0n) {
    throw new Error(
      "Deployer has a zero balance. Fund it from the BNB Chain faucet: https://www.bnbchain.org/en/testnet-faucet"
    );
  }

  console.log("\nDeploying Token42...");
  // The deployer becomes the initial owner and receives the initial supply.
  const token = await ethers.deployContract("Token42", [deployer.address]);
  await token.waitForDeployment();

  const address = await token.getAddress();
  const deployTx = token.deploymentTransaction();

  console.log("\n--- Deployment successful ---");
  console.log("Contract     :", address);
  console.log("Tx hash      :", deployTx?.hash ?? "n/a");
  console.log("Name         :", await token.name());
  console.log("Symbol       :", await token.symbol());
  console.log("Decimals     :", Number(await token.decimals()));
  console.log("Total supply :", ethers.formatUnits(await token.totalSupply(), 18));
  console.log("Max supply   :", ethers.formatUnits(await token.MAX_SUPPLY(), 18));
  console.log("Owner        :", await token.owner());

  const explorer = EXPLORERS[chainId];
  if (explorer) {
    console.log("\nExplorer     :", `${explorer}/token/${address}`);
    console.log("Verify with  :", `npx hardhat verify --network ${networkName} ${address} ${deployer.address}`);
  }

  await connection.close();
}

// Any rejected promise must set a non-zero exit code, otherwise a failed
// deployment would look like a success in CI or in a shell script.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
