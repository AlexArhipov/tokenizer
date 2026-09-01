// Reads the full public state of the token. No transaction, no gas, no wallet needed.
//
//   npx hardhat run deployment/ops/state.js --network sepolia
import { connect, printState, run } from "./_shared.js";

run(async () => {
  const ctx = await connect();
  const { ethers, token } = ctx;

  console.log("\n--- metadata ---");
  console.log("name()     :", await token.name());
  console.log("symbol()   :", await token.symbol());
  console.log("decimals() :", await token.decimals());
  console.log("owner()    :", await token.owner());
  console.log("getOwner() :", await token.getOwner(), "<- BEP-20 getter, same value");

  await printState(ctx, "supply");

  // The guarantee this token is built on, checked against the deployed ABI itself.
  const names = token.interface.fragments
    .filter((f) => f.type === "function")
    .map((f) => f.name);
  console.log("\n--- callable functions ---");
  console.log(names.sort().join(", "));
  console.log("mint present     :", names.includes("mint"));
  console.log("burnFrom present :", names.includes("burnFrom"));

  await ctx.connection.close();
});
