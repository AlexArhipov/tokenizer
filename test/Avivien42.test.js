// Test suite for Avivien42. Run with: npx hardhat test
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("Avivien42", function () {
  // A fresh token per test, so that no test depends on another one.
  async function deployToken() {
    const [owner, alice, bob] = await ethers.getSigners();
    const token = await ethers.deployContract("Avivien42", [owner.address]);
    return { token, owner, alice, bob };
  }

  describe("Metadata and initial state", function () {
    it("exposes the expected name, symbol and decimals", async function () {
      const { token } = await deployToken();
      expect(await token.name()).to.equal("Avivien42");
      expect(await token.symbol()).to.equal("AVI42");
      expect(await token.decimals()).to.equal(18n);
    });

    it("mints the whole supply to the address given to the constructor", async function () {
      const { token, owner } = await deployToken();
      const total = await token.TOTAL_SUPPLY();
      expect(await token.totalSupply()).to.equal(total);
      expect(await token.balanceOf(owner.address)).to.equal(total);
    });

    it("makes the constructor argument the owner", async function () {
      const { token, owner } = await deployToken();
      expect(await token.owner()).to.equal(owner.address);
    });

    it("exposes the BEP-20 getOwner(), mirroring owner()", async function () {
      const { token, owner } = await deployToken();
      expect(await token.getOwner()).to.equal(owner.address);
      expect(await token.getOwner()).to.equal(await token.owner());
    });
  });

  describe("Fixed supply", function () {
    it("has a total supply of exactly 1,000 tokens", async function () {
      const { token } = await deployToken();
      expect(await token.TOTAL_SUPPLY()).to.equal(ethers.parseUnits("1000", 18));
      expect(await token.totalSupply()).to.equal(ethers.parseUnits("1000", 18));
    });

    it("exposes neither a mint nor a burnFrom entry point", async function () {
      const { token } = await deployToken();
      // Read the compiled ABI rather than trusting a comment: if either function were
      // reintroduced, directly or through an inherited contract, this test fails.
      const functionNames = token.interface.fragments
        .filter((fragment) => fragment.type === "function")
        .map((fragment) => fragment.name);

      expect(functionNames).to.not.include("mint");
      expect(functionNames).to.not.include("burnFrom");
      expect(functionNames.filter((name) => /mint/i.test(name))).to.deep.equal([]);
    });
  });

  describe("ERC-20 transfers", function () {
    it("moves tokens between accounts and updates both balances", async function () {
      const { token, owner, alice } = await deployToken();
      const amount = ethers.parseUnits("100", 18);

      await expect(token.transfer(alice.address, amount))
        .to.emit(token, "Transfer")
        .withArgs(owner.address, alice.address, amount);

      expect(await token.balanceOf(alice.address)).to.equal(amount);
      expect(await token.balanceOf(owner.address)).to.equal(
        (await token.TOTAL_SUPPLY()) - amount
      );
    });

    it("rejects a transfer larger than the sender's balance", async function () {
      const { token, alice, bob } = await deployToken();
      await expect(token.connect(alice).transfer(bob.address, 1n))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
    });

    it("supports the approve / transferFrom allowance flow", async function () {
      const { token, owner, alice, bob } = await deployToken();
      const amount = ethers.parseUnits("50", 18);

      await token.approve(alice.address, amount);
      expect(await token.allowance(owner.address, alice.address)).to.equal(amount);

      await token.connect(alice).transferFrom(owner.address, bob.address, amount);

      expect(await token.balanceOf(bob.address)).to.equal(amount);
      // The allowance must be consumed by the transfer.
      expect(await token.allowance(owner.address, alice.address)).to.equal(0n);
    });

    it("rejects a transferFrom that exceeds the allowance", async function () {
      const { token, owner, alice, bob } = await deployToken();
      await token.approve(alice.address, 100n);
      await expect(token.connect(alice).transferFrom(owner.address, bob.address, 101n))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
    });
  });

  describe("Burning", function () {
    it("lets a holder burn their own tokens and reduces the total supply", async function () {
      const { token, owner } = await deployToken();
      const amount = ethers.parseUnits("42", 18);
      const before = await token.totalSupply();

      await token.burn(amount);

      expect(await token.totalSupply()).to.equal(before - amount);
      expect(await token.balanceOf(owner.address)).to.equal(before - amount);
    });

    it("lets any holder burn, not just the owner", async function () {
      const { token, alice } = await deployToken();
      const amount = ethers.parseUnits("25", 18);
      const before = await token.totalSupply();

      await token.transfer(alice.address, amount);
      await token.connect(alice).burn(amount);

      expect(await token.balanceOf(alice.address)).to.equal(0n);
      expect(await token.totalSupply()).to.equal(before - amount);
    });

    it("rejects burning more than the caller holds", async function () {
      const { token, alice } = await deployToken();
      await expect(token.connect(alice).burn(1n))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
    });

    it("burns permanently: the supply can never be restored", async function () {
      const { token } = await deployToken();
      const amount = ethers.parseUnits("100", 18);

      await token.burn(amount);
      const afterBurn = await token.totalSupply();

      // There is no mint entry point, so no call can bring the supply back.
      expect(token.mint).to.equal(undefined);
      expect(afterBurn).to.be.lessThan(await token.TOTAL_SUPPLY());
    });
  });

  describe("Two-step ownership transfer", function () {
    it("does not hand over ownership until the new owner accepts", async function () {
      const { token, owner, alice } = await deployToken();

      await token.transferOwnership(alice.address);
      // Ownership is only *pending* at this point.
      expect(await token.owner()).to.equal(owner.address);
      expect(await token.pendingOwner()).to.equal(alice.address);

      await token.connect(alice).acceptOwnership();
      expect(await token.owner()).to.equal(alice.address);
      expect(await token.getOwner()).to.equal(alice.address);
    });

    it("only lets the pending owner accept the transfer", async function () {
      const { token, alice, bob } = await deployToken();
      await token.transferOwnership(alice.address);
      await expect(token.connect(bob).acceptOwnership())
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(bob.address);
    });

    it("only lets the current owner start an ownership transfer", async function () {
      const { token, alice } = await deployToken();
      await expect(token.connect(alice).transferOwnership(alice.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(alice.address);
    });

    it("does not give the owner any power over another account's balance", async function () {
      const { token, owner, alice } = await deployToken();
      const amount = ethers.parseUnits("100", 18);
      await token.transfer(alice.address, amount);

      // Even the owner is just a spender: without an allowance, nothing moves.
      await expect(token.transferFrom(alice.address, owner.address, amount))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");

      expect(await token.balanceOf(alice.address)).to.equal(amount);
    });
  });
});
