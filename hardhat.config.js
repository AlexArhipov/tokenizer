// Hardhat 3 configuration for the Tokenizer project.
// Loads secrets from a .env file into process.env so that configVariable()
// can resolve them (it checks the encrypted Hardhat keystore first, then env vars).
import "dotenv/config";
import { configVariable } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

export default {
  // Toolbox bundles ethers, mocha/chai matchers, the network helpers and hardhat-verify.
  plugins: [hardhatToolboxMochaEthers],

  solidity: {
    version: "0.8.28",
    settings: {
      // The optimizer settings are part of the verification metadata:
      // whatever is set here must also be used when verifying on BscScan.
      optimizer: { enabled: true, runs: 200 },
    },
  },

  // The subject mandates a `code` folder at the repository root for the contracts.
  paths: {
    sources: "./code",
    tests: { mocha: "./test" },
  },

  networks: {
    // In-process EVM used by `npx hardhat test`. Nothing to configure, no real keys.
    hardhatMainnet: { type: "edr-simulated", chainType: "l1" },

    // BNB Smart Chain Testnet (chain id 97). Test network only - no real money involved.
    bscTestnet: {
      type: "http",
      chainType: "l1",
      chainId: 97,
      url: configVariable("BSC_TESTNET_RPC_URL"),
      accounts: [configVariable("DEPLOYER_PRIVATE_KEY")],
    },
  },

  // Source-code verification on the block explorer (Etherscan multichain API v2
  // covers BscScan, so a single Etherscan API key is enough).
  verify: {
    etherscan: { apiKey: configVariable("ETHERSCAN_API_KEY") },
  },
};
