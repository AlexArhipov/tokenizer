// Shared plumbing for the operation scripts in this folder: connecting to the network,
// attaching to the deployed token, and printing its state in a consistent way.
import { network } from "hardhat";

// The deployed contract. Override with TOKEN_ADDRESS to point the scripts elsewhere.
const DEFAULT_TOKEN = "0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b";

const EXPLORERS = {
  11155111: "https://sepolia.etherscan.io",
  97: "https://testnet.bscscan.com",
  56: "https://bscscan.com",
};

export async function connect() {
  const connection = await network.getOrCreate();
  const { ethers, networkName } = connection;

  const [signer] = await ethers.getSigners();
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const address = process.env.TOKEN_ADDRESS ?? DEFAULT_TOKEN;
  const token = await ethers.getContractAt("Avivien42", address);

  console.log("Network  :", networkName, `(chain id ${chainId})`);
  console.log("Contract :", address);
  console.log("Signer   :", signer.address);

  return { connection, ethers, token, signer, explorer: EXPLORERS[chainId] };
}

/** Prints the numbers a demonstration is about, read straight from the chain. */
export async function printState({ ethers, token, signer }, label, extraAccounts = []) {
  const fmt = (v) => ethers.formatUnits(v, 18).padStart(10);
  console.log(`\n--- ${label} ---`);
  console.log("totalSupply()  :", fmt(await token.totalSupply()), "AVI42   <- live state");
  console.log("TOTAL_SUPPLY() :", fmt(await token.TOTAL_SUPPLY()), "AVI42   <- constant in the bytecode");
  console.log("signer balance :", fmt(await token.balanceOf(signer.address)), "AVI42");
  for (const account of extraAccounts) {
    console.log(`${account.slice(0, 10)}... :`, fmt(await token.balanceOf(account)), "AVI42");
  }
}

/** Waits for a transaction and prints its hash, gas and explorer link. */
export async function report({ explorer }, label, tx) {
  const receipt = await tx.wait();
  console.log(`\n${label}`);
  console.log("  tx       :", receipt.hash);
  console.log("  gas used :", receipt.gasUsed.toString());
  console.log("  status   :", receipt.status === 1 ? "success" : "FAILED");
  if (explorer) console.log("  explorer :", `${explorer}/tx/${receipt.hash}`);
  return receipt;
}

/** Reads a whole-token amount from an environment variable. */
export function amountFrom(ethers, variable, fallback) {
  const raw = process.env[variable] ?? fallback;
  if (raw === undefined) {
    throw new Error(`Set ${variable} to the amount in whole tokens, e.g. ${variable}=10`);
  }
  return ethers.parseUnits(String(raw), 18);
}

/** Reads a required address from an environment variable. */
export function addressFrom(variable) {
  const value = process.env[variable];
  if (!value) throw new Error(`Set ${variable} to an address, e.g. ${variable}=0x...`);
  return value;
}

/** Runs a script body and turns any failure into a non-zero exit code. */
export function run(body) {
  body().catch((error) => {
    console.error("\n" + (error.shortMessage ?? error.message));
    process.exitCode = 1;
  });
}
