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

### 4.2 Add Ethereum Sepolia to MetaMask

Sepolia is a built-in network in MetaMask: enable *Show test networks* in the network
list and it appears there, no manual entry required. Its parameters, for reference or
for another wallet:

| Field | Value |
|---|---|
| Network name | Ethereum Sepolia |
| RPC URL | `https://data-seed-prebsc-1-s1.bnbchain.org:8545` |
| Chain ID | `11155111` |
| Currency symbol | `SepoliaETH` |
| Block explorer | `https://sepolia.etherscan.io` |

To deploy to BNB Smart Chain Testnet instead, use chain ID `97`, currency `tBNB`, RPC
`https://data-seed-prebsc-1-s1.bnbchain.org:8545` and explorer
`https://testnet.bscscan.com`. That network is configured in `hardhat.config.js` as
`bscTestnet` and needs no change to the contract.

### 4.3 Get free test ETH

Claim from a Sepolia faucet - [dev.chain.link/faucet](https://dev.chain.link/faucet)
(pick the *Native* tab), [sepoliafaucet.com](https://sepoliafaucet.com) or
[faucet.quicknode.com](https://faucet.quicknode.com) - by pasting the address of the
throwaway account.

Sepolia ETH has no monetary value; it only pays for gas on the test network. This
deployment cost **0.00079 SepoliaETH**, so a single faucet claim of 0.05 covers roughly
sixty deployments.

> The BNB Chain faucet now requires a minimum balance of real BNB on mainnet and was
> out of funds when this project was deployed, which is why Sepolia is the primary
> network here. See the *Why Ethereum Sepolia* section of the root `README.md`.

### 4.4 Export the private key

MetaMask: *Account details -> Show private key*. Copy it into `.env`:

```bash
cp .env.example .env
```

```dotenv
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545
DEPLOYER_PRIVATE_KEY=0xyour_throwaway_private_key
ETHERSCAN_API_KEY=your_etherscan_api_key

# The Sepolia RPC endpoint is a public node and is inlined in hardhat.config.js,
# so no variable is needed for it.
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
npx hardhat run deployment/deploy.js --network sepolia
```

The script prints the deployer address and balance, refuses to continue on a zero
balance, deploys the contract, then prints the contract address, the transaction hash,
the token metadata, the explorer link and the exact command needed to verify the source.

Copy the contract address into the table at the top of the root `README.md` and record
the run in [`../deployment/DEPLOYMENT_LOG.md`](../deployment/DEPLOYMENT_LOG.md).

Replacing `--network sepolia` with `--network bscTestnet` deploys the identical source
to BNB Smart Chain Testnet; nothing else changes.

---

## 6. Verifying the source

Verification publishes the Solidity source next to the bytecode, so anyone can read what
the contract actually does. An unverified token contract is, correctly, treated as
suspicious.

Get a free API key at [etherscan.io/apidashboard](https://etherscan.io/apidashboard) —
the multichain v2 API covers Sepolia and BscScan alike — put it in `.env`, then:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <INITIAL_OWNER_ADDRESS>
```

The second argument is the constructor argument — the address that received ownership
and the whole supply, i.e. the deployer.

One command submits to three verifiers: Etherscan, Blockscout and Sourcify. Etherscan may
answer `does not have bytecode` for the first minute or two after deployment — that is
its indexer lagging behind the chain, not a configuration error. Re-run the same command
and it succeeds.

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
npx hardhat console --network sepolia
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

### 7.4 Doing it from the terminal

Every operation also has a small script in [`../deployment/ops/`](../deployment/ops/), so
the token can be demonstrated reproducibly instead of by clicking through a website. Each
one prints the relevant state before and after, with the transaction hash and an explorer
link.

Parameters are passed as environment variables, which the two shells spell differently.

**bash / zsh** (macOS, Linux, Git Bash on Windows):

```bash
# read everything: metadata, supply, and the list of callable functions
npx hardhat run deployment/ops/state.js --network sepolia

# show the failure paths - sends nothing, spends no gas
npx hardhat run deployment/ops/revert.js --network sepolia

# move tokens
TO=0xRecipient AMOUNT=10 npx hardhat run deployment/ops/transfer.js --network sepolia

# destroy your own tokens, permanently
AMOUNT=42 npx hardhat run deployment/ops/burn.js --network sepolia

# grant a spender an allowance
SPENDER=0xSpender AMOUNT=50 npx hardhat run deployment/ops/approve.js --network sepolia
```

**PowerShell** (the default terminal on Windows). It has no inline `VAR=value command`
form: the variable is assigned first, then the command runs, separated by `;`.

```powershell
# read everything: metadata, supply, and the list of callable functions
npx hardhat run deployment/ops/state.js --network sepolia

# show the failure paths - sends nothing, spends no gas
npx hardhat run deployment/ops/revert.js --network sepolia

# move tokens
$env:TO="0xRecipient"; $env:AMOUNT="10"; npx hardhat run deployment/ops/transfer.js --network sepolia

# destroy your own tokens, permanently
$env:AMOUNT="42"; npx hardhat run deployment/ops/burn.js --network sepolia

# grant a spender an allowance
$env:SPENDER="0xSpender"; $env:AMOUNT="50"; npx hardhat run deployment/ops/approve.js --network sepolia
```

> **PowerShell gotcha.** `$env:` variables persist for the rest of the terminal session,
> so an `AMOUNT` left over from a transfer will silently be picked up by the next burn.
> Always set it explicitly, or clear it afterwards:
>
> ```powershell
> Remove-Item Env:AMOUNT, Env:TO, Env:SPENDER -ErrorAction SilentlyContinue
> ```

`TOKEN_ADDRESS` overrides the contract the scripts talk to; without it they use the
deployed Avivien42. Adding `--network bscTestnet` runs the same script against BNB Smart
Chain instead.

`revert.js` is worth a look: it uses `staticCall`, which executes the function against the
current chain state on the node and returns the revert payload without ever broadcasting a
transaction. That payload is decoded against the ABI, so the output is the custom error
with its arguments - the balance held and the amount requested - rather than a bare
"execution reverted".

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
| `Deployer has a zero balance` | The account has no test ETH. Claim from a faucet (section 4.3). |
| `insufficient funds for gas` | Same cause — the balance is too small for the gas price. |
| `does not have bytecode` on verify | The explorer has not indexed the contract yet. Wait a minute and re-run the same command. |
| `invalid private key` | `DEPLOYER_PRIVATE_KEY` is malformed. It must be 64 hex characters, `0x`-prefixed. |
| `Configuration variable ... not found` | The variable is missing from both `.env` and the keystore. See section 4.4. |
| Verification: `already verified` | The identical bytecode was verified before. Nothing to do. |
| Verification: `bytecode does not match` | Compiler version or optimizer settings differ. Verify from this repository so the pinned settings are used. |
| Timeouts / `SERVER_ERROR` from the RPC | The public endpoint is rate-limiting. Retry, or use a different RPC URL. |
