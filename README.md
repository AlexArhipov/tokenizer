# Tokenizer — Token42 (T42)

A BEP-20 token built for the 42 School **Tokenizer** project, deployed on the
**BNB Smart Chain Testnet**.

| | |
|---|---|
| **Token name** | Token42 |
| **Ticker** | T42 |
| **Decimals** | 18 |
| **Initial supply** | 4,200,000 T42 |
| **Max supply** | 42,000,000 T42 (hard cap) |
| **Standard** | BEP-20 (byte-for-byte compatible with ERC-20) |
| **Network** | BNB Smart Chain Testnet (chain id `97`) |
| **Contract address** | `TODO: fill in after deployment` |
| **Block explorer** | `TODO: https://testnet.bscscan.com/token/<address>` |

## Repository layout

```
.
├── README.md          # this file — the choices made and why
├── code/              # the smart contract source
├── deployment/        # deployment and verification scripts
├── documentation/     # user guide + whitepaper
└── test/              # automated test suite (17 tests)
```

## Choices and the reasons behind them

### Why BNB Smart Chain Testnet

The subject ships in partnership with BNB Chain and links its faucet, so BSC is the
intended target. Concretely it wins on three points:

- **Free to use.** The BNB Chain faucet hands out tBNB with no minimum-balance
  requirement, so the whole project can be built without touching real money — which
  the subject explicitly requires.
- **EVM compatible.** BSC runs the same EVM as Ethereum, so the entire mature Ethereum
  tooling stack (Solidity, Hardhat, OpenZeppelin, MetaMask, BscScan) works unchanged.
- **BEP-20 == ERC-20.** BEP-20 is the ERC-20 interface applied to BSC. The same contract
  is therefore valid on any EVM chain, which keeps the work portable.

### Why Solidity

Solidity is the language the EVM ecosystem is actually written in. Every audited
library, every tutorial and every verification tool assumes it. Picking anything else
(Vyper, Yul) would mean giving up OpenZeppelin and BscScan's Solidity verifier for no
benefit at this scale.

### Why Hardhat

Hardhat was chosen over Truffle and Remix because:

- **Truffle is discontinued** (ConsenSys sunset it in 2023), so building on it means
  building on an unmaintained tool.
- **Remix is a browser IDE.** It is excellent for a quick experiment, but the project
  requires a git repository with reproducible, reviewable scripts. Remix does not give
  you a committed deployment script or a test suite.
- **Hardhat** gives an in-process EVM for fast tests, a scriptable deployment flow, and
  `hardhat-verify` for one-command source verification on BscScan.

Foundry would have been a reasonable alternative; Hardhat was preferred because the
project's tooling (Node.js, npm) was already present and its JavaScript scripts are
easier to read during a peer review than Solidity test contracts.

### Why OpenZeppelin instead of writing ERC-20 by hand

This is the single most important decision in the project.

Writing the ERC-20 interface from scratch is about 60 lines of code, and it is also
where the overwhelming majority of historical token bugs live: wrong return values,
missing events, unchecked arithmetic, broken allowance accounting. OpenZeppelin's
implementation is audited, is used by a large share of tokens in production, and is
what any reviewer already knows how to read.

Reusing a reviewed implementation and spending the saved effort on the parts that are
actually specific to this token (the supply cap, the privilege model) is the safer
engineering trade-off. The contract is still fully understood and documented — see
[`code/Token42.sol`](code/Token42.sol).

### Security decisions

The subject asks to think about "ownership and privileges". The privilege model is
deliberately minimal:

| Decision | Reason |
|---|---|
| **Hard cap** `MAX_SUPPLY = 42,000,000`, declared `constant` | Baked into the bytecode. Not even the owner can raise it, so holders have a guarantee that the supply cannot be inflated arbitrarily. |
| **`Ownable2Step`** instead of `Ownable` | Ownership transfer requires the recipient to call `acceptOwnership()`. A typo in the target address can no longer permanently brick the contract. |
| **No pause, no blacklist, no forced transfer** | Every privileged function that can touch a user's balance is an attack surface and a rug-pull vector. The owner can only mint (up to the cap) — it can never move or freeze somebody else's tokens. |
| **`burn` / `burnFrom` from `ERC20Burnable`** | Holders control their own tokens. `burnFrom` still requires an explicit allowance, so nobody can burn another account's balance. |
| **Owner passed to the constructor** | Rather than hardcoding `msg.sender`, the initial owner is an explicit argument, so the deployer key and the owner role do not have to be the same account. |
| **Custom error `MaxSupplyExceeded`** | Cheaper than a revert string and it reports both the requested supply and the cap, which makes failures diagnosable. |
| **Secrets never committed** | The private key lives in a git-ignored `.env` (or in Hardhat's encrypted keystore). Only `.env.example` is tracked. |

### Why a fixed 18 decimals

18 is the ERC-20/BEP-20 de-facto standard and what wallets, explorers and DEXs assume
by default. Deviating from it is a well-known source of integration bugs, so
`decimals()` is left at the OpenZeppelin default.

## Quick start

```bash
npm install                  # install dependencies
npx hardhat build            # compile the contract
npx hardhat test             # run the 17-test suite
```

Deploying to BNB Smart Chain Testnet:

```bash
cp .env.example .env         # then fill in your RPC URL and a throwaway private key
npx hardhat run deployment/deploy.js --network bscTestnet
```

Full step-by-step instructions — including getting free tBNB, verifying the source on
BscScan and adding the token to MetaMask — are in
[`documentation/README.md`](documentation/README.md).

## Documentation

- [`documentation/README.md`](documentation/README.md) — installation, deployment,
  verification and usage guide.
- [`documentation/whitepaper.md`](documentation/whitepaper.md) — what the token
  represents, its supply policy and its governance model.
