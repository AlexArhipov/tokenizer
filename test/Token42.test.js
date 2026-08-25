// Test suite for Token42. Run with: npx hardhat test
// Everything runs on Hardhat's in-process EVM - no network, no keys, no real money.
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("Token42", function () {
  // Deploys a fresh token before each test so that no test depends on another one.
  async function deployToken() {
    const [owner, alice, bob] = await ethers.getSigners();
    const token = await ethers.deployContract("Token42", [owner.address]);
    return { token, owner, alice, bob };
  }

  describe("Metadata and initial state", function () {
    it("exposes the expected name, symbol and decimals", async function () {
      const { token } = await deployToken();
      expect(await token.name()).to.equal("Token42");
      expect(await token.symbol()).to.equal("T42");
      expect(await token.decimals()).to.equal(18n);
    });

    it("mints the initial supply to the address given to the constructor", async function () {
      const { token, owner } = await deployToken();
      const initial = await token.INITIAL_SUPPLY();
      expect(await token.totalSupply()).to.equal(initial);
      expect(await token.balanceOf(owner.address)).to.equal(initial);
    });

    it("makes the constructor argument the owner", async function () {
      const { token, owner } = await deployToken();
      expect(await token.owner()).to.equal(owner.address);
    });
  });

  describe("ERC-20 transfers", function () {
    it("moves tokens between accounts and updates both balances", async function () {
      const { token, owner, alice } = await deployToken();
      const amount = ethers.parseUnits("1000", 18);

      await expect(token.transfer(alice.address, amount))
        .to.emit(token, "Transfer")
        .withArgs(owner.address, alice.address, amount);

      expect(await token.balanceOf(alice.address)).to.equal(amount);
    });

    it("rejects a transfer larger than the sender's balance", async function () {
      const { token, alice, bob } = await deployToken();
      // Alice owns nothing, so any transfer from her must revert.
      await expect(token.connect(alice).transfer(bob.address, 1n))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
    });

    it("supports the approve / transferFrom allowance flow", async function () {
      const { token, owner, alice, bob } = await deployToken();
      const amount = ethers.parseUnits("500", 18);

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

  describe("Minting and the supply cap", function () {
    it("lets the owner mint new tokens", async function () {
      const { token, alice } = await deployToken();
      const amount = ethers.parseUnits("1", 18);
      const before = await token.totalSupply();

      await expect(token.mint(alice.address, amount))
        .to.emit(token, "TokensMinted")
        .withArgs(alice.address, amount);

      expect(await token.totalSupply()).to.equal(before + amount);
      expect(await token.balanceOf(alice.address)).to.equal(amount);
    });

    it("blocks minting from a non-owner account", async function () {
      const { token, alice } = await deployToken();
      await expect(token.connect(alice).mint(alice.address, 1n))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(alice.address);
    });

    it("refuses to mint past MAX_SUPPLY, even for the owner", async function () {
      const { token, owner } = await deployToken();
      const remaining = await token.remainingMintableSupply();

      // Minting exactly the remaining amount must succeed...
      await token.mint(owner.address, remaining);
      expect(await token.totalSupply()).to.equal(await token.MAX_SUPPLY());

      // ...and a single extra unit must revert.
      await expect(token.mint(owner.address, 1n))
        .to.be.revertedWithCustomError(token, "MaxSupplyExceeded");
    });

    it("reports the remaining mintable supply correctly", async function () {
      const { token } = await deployToken();
      const cap = await token.MAX_SUPPLY();
      const supply = await token.totalSupply();
      expect(await token.remainingMintableSupply()).to.equal(cap - supply);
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

    it("does not let anyone burn another account's tokens without an allowance", async function () {
      const { token, owner, alice } = await deployToken();
      await expect(token.connect(alice).burnFrom(owner.address, 1n))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
    });

    it("frees up minting room again after a burn", async function () {
      const { token, owner } = await deployToken();
      const amount = ethers.parseUnits("42", 18);
      const before = await token.remainingMintableSupply();
      await token.burn(amount);
      expect(await token.remainingMintableSupply()).to.equal(before + amount);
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
  });
});
