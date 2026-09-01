// Demonstrates the failure paths without sending anything: staticCall executes the
// function against the current state on the node and returns the revert reason, so
// this script costs no gas and changes nothing.
//
//   npx hardhat run deployment/ops/revert.js --network sepolia
import { connect, run } from "./_shared.js";

run(async () => {
  const ctx = await connect();
  const { ethers, token, signer } = ctx;

  const huge = ethers.parseUnits("1000000", 18);
  const dead = "0x000000000000000000000000000000000000dEaD";

  // The revert payload travels back as raw bytes: a 4-byte error selector plus its
  // arguments. Decoding it against the ABI is what turns "execution reverted" into a
  // named error with the actual numbers - which is the point of custom errors.
  const decode = (error) => {
    const data = error.data ?? error.info?.error?.data;
    if (!data || data === "0x") return error.shortMessage ?? error.message;
    const parsed = token.interface.parseError(data);
    const args = parsed.args.map((a) =>
      typeof a === "bigint" ? ethers.formatUnits(a, 18) : String(a)
    );
    return `${parsed.name}(${args.join(", ")})`;
  };

  const expectRevert = async (label, call) => {
    try {
      await call();
      console.log(`${label} : NO REVERT - unexpected`);
    } catch (error) {
      console.log(`${label} : ${decode(error)}`);
    }
  };

  console.log("\n--- failure paths (nothing is sent, no gas spent) ---\n");

  await expectRevert("transfer beyond balance   ", () =>
    token.transfer.staticCall(dead, huge)
  );

  await expectRevert("transferFrom w/o allowance", () =>
    token.transferFrom.staticCall(dead, signer.address, huge)
  );

  await expectRevert("burn beyond balance       ", () => token.burn.staticCall(huge));

  console.log("\nEach rejection is an OpenZeppelin custom error carrying the numbers");
  console.log("involved - the balance held and the amount requested - rather than a");
  console.log("revert string. Amounts above are shown in whole tokens.");

  await ctx.connection.close();
});
