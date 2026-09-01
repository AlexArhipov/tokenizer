// Grants a spender an allowance and prints it back.
//
//   SPENDER=0xSpender AMOUNT=50 npx hardhat run deployment/ops/approve.js --network sepolia
//
// This is the first half of the two-step delegation flow: the spender can later call
// transferFrom up to this amount, and no further.
import { connect, report, run, amountFrom, addressFrom } from "./_shared.js";

run(async () => {
  const ctx = await connect();
  const { ethers, token, signer } = ctx;

  const spender = addressFrom("SPENDER");
  const amount = amountFrom(ethers, "AMOUNT", "50");
  const show = async (label) =>
    console.log(
      `allowance(${label}) :`,
      ethers.formatUnits(await token.allowance(signer.address, spender), 18),
      "AVI42"
    );

  await show("before");
  console.log(`\nApproving ${ethers.formatUnits(amount, 18)} AVI42 for ${spender}...`);
  await report(ctx, "approve", await token.approve(spender, amount));
  await show("after ");

  console.log("\nThe tokens have not moved: an allowance is a permission, not a transfer.");
  await ctx.connection.close();
});
