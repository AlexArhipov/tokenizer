// Hardhat 3 configuration. dotenv loads .env into process.env so that configVariable()
// can resolve secrets: it checks Hardhat's encrypted keystore first, then env vars.
import "dotenv/config";
import { configVariable } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

export default {
  plugins: [hardhatToolboxMochaEthers],

  solidity: {
    version: "0.8.28",
    settings: {
      // These settings are part of the verification metadata: BscScan must be given
      // exactly the same ones or the bytecode comparison fails.
      optimizer: { enabled: true, runs: 200 },
    },
  },

  // The subject mandates a `code` folder at the repository root for the contracts.
  paths: {
    sources: "./code",
    tests: { mocha: "./test" },
  },

  networks: {
    // In-process EVM used by `npx hardhat test`. No network, no keys.
    hardhatMainnet: { type: "edr-simulated", chainType: "l1" },

    // BNB Smart Chain Testnet. Test network only - no real money involved.
    bscTestnet: {
      type: "http",
      chainType: "l1",
      chainId: 97,
      url: configVariable("BSC_TESTNET_RPC_URL"),
      accounts: [configVariable("DEPLOYER_PRIVATE_KEY")],
    },

    // Ethereum Sepolia. Secondary target: the same source deployed unchanged on a
    // second EVM chain, which is what "BEP-20 is ERC-20" means in practice.
    // The RPC endpoint is a public node, so it is not a secret and is inlined here.
    sepolia: {
      type: "http",
      chainType: "l1",
      chainId: 11155111,
      url: "https://ethereum-sepolia-rpc.publicnode.com",
      accounts: [configVariable("DEPLOYER_PRIVATE_KEY")],
    },
  },

  // Etherscan's multichain API v2 covers BscScan, so one Etherscan key is enough.
  verify: {
    etherscan: { apiKey: configVariable("ETHERSCAN_API_KEY") },
  },
};
