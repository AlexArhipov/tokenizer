# Tokenizer — Avivien42 (AVI42)

A BEP-20 token built for the 42 School **Tokenizer** project, deployed on the
**BNB Smart Chain Testnet**.

| | |
|---|---|
| **Token name** | Avivien42 |
| **Ticker** | AVI42 |
| **Decimals** | 18 |
| **Total supply** | 1,000 AVI42 — fixed, minted once at deployment |
| **Minting** | none — the contract has no mint function |
| **Standard** | BEP-20 (the ERC-20 interface plus `getOwner()`) |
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
└── test/              # automated test suite (18 tests)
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
actually specific to this token (the supply policy, the privilege model) is the safer
engineering trade-off. The contract is still fully understood and documented — see
[`code/Avivien42.sol`](code/Avivien42.sol).

### Why 1,000 tokens, and why the supply is fixed

The subject says nothing at all about the supply — it only requires "42" in the name,
which the token name already carries. Both numbers below are therefore project decisions
and are defended as such.

**Fixed rather than mintable.** An owner-callable `mint()` would mean that every holder's
share can be diluted at any moment by a single address. The cap that usually accompanies
it only bounds the dilution; it does not remove it, and it still asks holders to trust
that the key behind that address is neither malicious nor stolen. Removing the function
removes the question: the supply written in the source is the supply that will exist
forever. That guarantee is verifiable by anybody reading the verified source on BscScan,
and it does not depend on anyone's good behaviour.

The cost of the decision is accepted knowingly: if more tokens are ever needed, there is
no way to issue them — a new contract would have to be deployed. For a token whose supply
policy is "there is no supply policy, it is a constant", that is the point rather than a
limitation.

**1,000 rather than millions.** Large round supplies in this space are mostly theatre:
the number is chosen so that a single token looks cheap. This token has no price and no
market, so there is nothing to stage. 1,000 is a quantity a human can hold in their head,
and it makes the arithmetic during the defense readable — burn 42 tokens and `totalSupply`
visibly goes to 958.

Note that a small count costs no precision: with 18 decimals the smallest transferable
unit is 10⁻¹⁸ of a token, so 1,000 tokens still divide into 10²¹ pieces.

### Security decisions

The subject asks to think about "ownership and privileges". The conclusion reached here
is that the safest set of privileges is the empty one:

| Decision | Reason |
|---|---|
| **Fixed supply**, minted once in the constructor | There is no `mint` function anywhere in the contract, so nobody — not the owner, not the deployer — can ever create another token. Holders do not have to trust a promise not to inflate their share: inflation is impossible by construction. |
| **No privileged functions at all** | The contract contains no `onlyOwner` entry point. There is no mint, no pause, no blacklist and no forced transfer. A stolen owner key gives an attacker no power whatsoever over the token. |
| **The owner role exists only as BEP-20 `getOwner()`** | BEP-20 extends ERC-20 with `getOwner()`, which identifies who issued the token. Being that on-chain label is the entire purpose of the role here. |
| **`Ownable2Step`** instead of `Ownable` | Handing the issuer label to a mistyped address would misattribute the token permanently. The two-step handover makes that impossible: the new owner has to accept the role from their own account. |
| **`burn` written directly, without `ERC20Burnable`** | The OpenZeppelin extension also ships `burnFrom`, which lets an approved spender destroy somebody else's tokens. This token has no integration that needs it, so only `burn` is exposed: the burner is always `msg.sender`, and destroying tokens you do not hold is not merely forbidden but impossible. |
| **Owner passed to the constructor** | Rather than hardcoding `msg.sender`, the initial owner is an explicit argument, so the deployer key and the owner role do not have to be the same account. |
| **Secrets never committed** | The private key lives in a git-ignored `.env` (or in Hardhat's encrypted keystore). Only `.env.example` is tracked. |

### Why a fixed 18 decimals

18 is the ERC-20/BEP-20 de-facto standard and what wallets, explorers and DEXs assume
by default. Deviating from it is a well-known source of integration bugs, so
`decimals()` is left at the OpenZeppelin default.

## Quick start

```bash
npm install                  # install dependencies
npx hardhat build            # compile the contract
npx hardhat test             # run the 18-test suite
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
- [`documentation/defense-qa.md`](documentation/defense-qa.md) — question-and-answer sheet
  (in Russian) covering the blockchain concepts and every design decision made here.
