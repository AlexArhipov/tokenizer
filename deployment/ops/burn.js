// Permanently destroys tokens held by the signer.
//
//   AMOUNT=42 npx hardhat run deployment/ops/burn.js --network sepolia
//
// burn() debits msg.sender: the account is not a parameter, so this can only ever
// destroy the signer's own tokens.
import { connect, printState, report, run, amountFrom } from "./_shared.js";

run(async () => {
  const ctx = await connect();
  const { ethers, token } = ctx;

  const amount = amountFrom(ethers, "AMOUNT", "42");

  await printState(ctx, "before");
  console.log(`\nBurning ${ethers.formatUnits(amount, 18)} AVI42...`);
  await report(ctx, "burn", await token.burn(amount));
  await printState(ctx, "after");

  console.log("\ntotalSupply went down and cannot go back up: there is no mint function.");
  await ctx.connection.close();
});
