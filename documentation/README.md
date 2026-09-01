# Avivien42 — User and operator guide

Everything needed to build, test, deploy, verify and use **Avivien42 (AVI42)**.

---

## 1. Requirements

| Tool | Version used | Check |
|---|---|---|
| Node.js | 24.x (Hardhat 3 needs >= 22) | `node --version` |
| npm | 11.x | `npm --version` |
| git | any recent | `git --version` |
| MetaMask | browser extension | — |

No global Solidity install is needed: Hardhat downloads the `solc` 0.8.28 compiler
itself on the first build.

---

## 2. Installation

```bash
git clone <this-repository>
cd 42_tokenizer
npm install
```

---

## 3. Build and test

```bash
npx hardhat build     # compiles code/Avivien42.sol -> artifacts/
npx hardhat test      # runs the full suite on an in-process EVM
```

The test suite covers the ERC-20 surface (transfer, approve, transferFrom and their
failure cases), the fixed supply and the absence of any mint or burnFrom entry point,
burning, and the two-step ownership transfer. It runs entirely offline — no network, no keys, no gas.

You can also deploy against a throwaway in-memory chain, which is the fastest way to
sanity-check the deployment script:

```bash
npx hardhat run deployment/deploy.js
```

---

## 4. Preparing a testnet deployment

### 4.1 Create a throwaway wallet

Do **not** reuse a wallet that holds real funds. In MetaMask: *Account menu ->
Add account -> Add a new account*. This account exists only for this project.

### 4.2 Add BNB Smart Chain Testnet to MetaMask

| Field | Value |
|---|---|
| Network name | BNB Smart Chain Testnet |
| RPC URL | `https://data-seed-prebsc-1-s1.bnbchain.org:8545` |
| Chain ID | `97` |
| Currency symbol | `tBNB` |
| Block explorer | `https://testnet.bscscan.com` |

### 4.3 Get free tBNB

Go to the [BNB Chain faucet](https://www.bnbchain.org/en/testnet-faucet), paste the
address of the throwaway account and claim. tBNB has no monetary value; it only pays
for gas on the test network. A deployment costs a small fraction of one tBNB.

### 4.4 Export the private key

MetaMask: *Account details -> Show private key*. Copy it into `.env`:

```bash
cp .env.example .env
```

```dotenv
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545
DEPLOYER_PRIVATE_KEY=0xyour_throwaway_private_key
ETHERSCAN_API_KEY=your_etherscan_api_key
```

> `.env` is listed in `.gitignore` and must never be committed. Verify with
> `git status` before every commit — a leaked key means an emptied wallet.

**More secure alternative.** Hardhat 3 ships an encrypted keystore, so the key never
sits in plain text on disk:

```bash
npx hardhat keystore set DEPLOYER_PRIVATE_KEY
npx hardhat keystore set BSC_TESTNET_RPC_URL
npx hardhat keystore set ETHERSCAN_API_KEY
```

The config resolves these through `configVariable()`, which checks the keystore first
and falls back to environment variables, so either method works.

---

## 5. Deploying

```bash
npx hardhat run deployment/deploy.js --network bscTestnet
```

The script prints the deployer address and balance, refuses to continue on a zero
balance, deploys the contract, then prints the contract address, the transaction hash,
the token metadata, the explorer link and the exact command needed to verify the source.

Copy the contract address into the table at the top of the root `README.md`.

---

## 6. Verifying the source on BscScan

Verification publishes the Solidity source next to the bytecode, so anyone can read
what the contract actually does. An unverified token contract is, correctly, treated
as suspicious.

Get a free API key at [etherscan.io/apidashboard](https://etherscan.io/apidashboard)
(the multichain v2 API covers BscScan), put it in `.env`, then:

```bash
npx hardhat verify --network bscTestnet <CONTRACT_ADDRESS> <INITIAL_OWNER_ADDRESS>
```

The second argument is the constructor argument — the address that received ownership
and the initial supply, i.e. the deployer.

> If verification fails, the cause is almost always a settings mismatch. The optimizer
> must be **enabled with `runs: 200`** and the compiler must be **0.8.28** — both are
> pinned in `hardhat.config.js`, so as long as you verify from this repository the
> settings will line up.

---

## 7. Using the token

### 7.1 Add it to MetaMask

*Import tokens -> Custom token -> paste the contract address.* The symbol (`AVI42`) and
decimals (`18`) are read from the contract automatically. The deployer balance of
1,000 AVI42 should appear.

### 7.2 Transfer

Send tokens from MetaMask like any other asset, or from the Hardhat console:

```bash
npx hardhat console --network bscTestnet
```

```js
const { ethers } = await network.getOrCreate();
const token = await ethers.getContractAt("Avivien42", "<CONTRACT_ADDRESS>");

await token.transfer("0xRecipient", ethers.parseUnits("100", 18));
await token.balanceOf("0xRecipient");
```

### 7.3 Read the state

```js
await token.name();                      // "Avivien42"
await token.symbol();                    // "AVI42"
await token.decimals();                  // 18
await token.totalSupply();               // current supply, in wei-like units
await token.TOTAL_SUPPLY();              // 1,000 * 1e18, the whole supply, fixed
await token.owner();                     // the issuer (holds no privileges)
await token.getOwner();                  // same value, BEP-20 spelling
```

---

## 8. Public API reference

### Standard BEP-20 / ERC-20

| Function | Description |
|---|---|
| `name()` | Token name, `"Avivien42"`. |
| `symbol()` | Ticker, `"AVI42"`. |
| `decimals()` | Always `18`. |
| `totalSupply()` | Tokens currently in circulation. |
| `balanceOf(address)` | Balance of an account. |
| `transfer(address to, uint256 amount)` | Send tokens from the caller. |
| `approve(address spender, uint256 amount)` | Authorise `spender` to move up to `amount`. |
| `allowance(address owner, address spender)` | Remaining authorised amount. |
| `transferFrom(address from, address to, uint256 amount)` | Spend an allowance. |

Events: `Transfer(from, to, value)`, `Approval(owner, spender, value)`.

### Burning

| Function | Access | Description |
|---|---|---|
| `burn(uint256 amount)` | any holder | Permanently destroy tokens held by the caller. The account debited is `msg.sender`, so nobody can burn tokens they do not hold. |

There is no `burnFrom`: OpenZeppelin's `ERC20Burnable` extension is not inherited, because
this token has no integration that needs an approved spender to destroy somebody else's
balance.

### Avivien42 specific

| Function | Access | Description |
|---|---|---|
| `TOTAL_SUPPLY()` | public constant | The complete supply: `1_000 * 1e18`, minted once in the constructor. |
| `getOwner()` | public view | The issuer, as required by the BEP-20 specification. Same value as `owner()`. |

There is no `mint` function and no owner-only function of any kind. The only supply
change that can ever occur is a burn, which lowers `totalSupply()` permanently.

### Ownership (`Ownable2Step`)

| Function | Access | Description |
|---|---|---|
| `owner()` | public view | Current owner. |
| `pendingOwner()` | public view | Address that has been offered ownership. |
| `transferOwnership(address newOwner)` | **owner only** | Offer ownership. Does **not** take effect yet. |
| `acceptOwnership()` | **pending owner only** | Complete the transfer. |
| `renounceOwnership()` | **owner only** | Permanently drop the owner role. Only clears the issuer label; balances, transfers and burns are unaffected. |

---

## 9. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Deployer has a zero balance` | The account has no tBNB. Claim from the faucet (section 4.3). |
| `insufficient funds for gas` | Same cause — the balance is too small for the gas price. |
| `invalid private key` | `DEPLOYER_PRIVATE_KEY` is malformed. It must be 64 hex characters, `0x`-prefixed. |
| `Configuration variable ... not found` | The variable is missing from both `.env` and the keystore. See section 4.4. |
| Verification: `already verified` | The identical bytecode was verified before. Nothing to do. |
| Verification: `bytecode does not match` | Compiler version or optimizer settings differ. Verify from this repository so the pinned settings are used. |
| Timeouts / `SERVER_ERROR` from the RPC | The public endpoint is rate-limiting. Retry, or use a different RPC URL. |
