// Transfers tokens from the signer to another account.
//
//   TO=0xRecipient AMOUNT=10 npx hardhat run deployment/ops/transfer.js --network sepolia
import { connect, printState, report, run, amountFrom, addressFrom } from "./_shared.js";

run(async () => {
  const ctx = await connect();
  const { ethers, token } = ctx;

  const to = addressFrom("TO");
  const amount = amountFrom(ethers, "AMOUNT", "10");

  await printState(ctx, "before", [to]);
  console.log(`\nTransferring ${ethers.formatUnits(amount, 18)} AVI42 to ${to}...`);
  await report(ctx, "transfer", await token.transfer(to, amount));
  await printState(ctx, "after", [to]);

  console.log("\ntotalSupply is unchanged: a transfer moves tokens, it does not create them.");
  await ctx.connection.close();
});
