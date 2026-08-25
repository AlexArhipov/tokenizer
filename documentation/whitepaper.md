# Token42 (T42) — Whitepaper

**Version 1.0 — 42 School "Tokenizer" project**

---

## 1. Abstract

Token42 (`T42`) is a fungible BEP-20 token deployed on the BNB Smart Chain Testnet. It
is an **educational asset**: it exists to demonstrate the full lifecycle of a token —
design, implementation, testing, deployment, source verification and usage — and it
carries no monetary value and makes no financial promise.

Within the 42 community, T42 is intended as a **peer-recognition unit**: a
transferable, countable way to acknowledge help given between students, backed by a
supply policy that cannot be silently changed.

---

## 2. Why this token exists

Recognition inside a peer-learning community is normally informal and leaves no trace.
A token turns it into something with three properties that a "thank you" does not have:

1. **Scarce.** The supply is capped, so an acknowledgement costs the giver something.
2. **Transferable.** It can be passed on, so recognition can propagate.
3. **Auditable.** Every transfer is a public, permanent event on the chain.

The point is not the token's price — it has none. The point is that these three
properties are enforced by code rather than by trust in an administrator.

---

## 3. Token specification

| Property | Value |
|---|---|
| Name | Token42 |
| Symbol | T42 |
| Decimals | 18 |
| Standard | BEP-20 (ERC-20 compatible) |
| Initial supply | 4,200,000 T42 |
| Maximum supply | 42,000,000 T42 |
| Chain | BNB Smart Chain Testnet (chain id 97) |
| Contract | `TODO: fill in after deployment` |

The numbers are a nod to the project constraint that the token must contain "42": the
cap is 42 million, and the genesis supply is exactly one tenth of it.

---

## 4. Supply policy

### 4.1 Hard cap

`MAX_SUPPLY` is declared as a Solidity `constant`. Constants are inlined into the
contract bytecode at compile time — there is no storage slot holding the cap, so there
is no way to write a new value to it. Since the contract is not upgradeable and has no
proxy, the cap is fixed for the lifetime of the contract.

`mint()` checks `totalSupply() + amount` against the cap and reverts with the custom
error `MaxSupplyExceeded(requested, cap)` if it would be crossed. This check is
unconditional and applies to the owner exactly as it applies to anyone else.

### 4.2 Genesis distribution

At deployment, `INITIAL_SUPPLY` (4,200,000 T42, 10% of the cap) is minted to the
address passed to the constructor. The remaining 90% is not pre-minted: it can only
come into existence through later `mint()` calls, each of which is a public,
individually visible transaction.

This is a deliberate choice over minting the full supply upfront. Issuing tokens
progressively keeps the on-chain record of *when* and *to whom* supply was created,
which is exactly the information a holder needs to judge whether the issuer is
behaving as described.

### 4.3 Deflation

Any holder may call `burn(amount)` to permanently destroy their own tokens, which
lowers `totalSupply()` and, correspondingly, raises `remainingMintableSupply()`. Burnt
tokens are gone; the cap is a ceiling on supply in circulation, not a lifetime issuance
budget.

`burnFrom(account, amount)` exists for integrations, but it consumes an ERC-20
allowance, so it can never be used to destroy tokens the caller was not explicitly
authorised to spend.

---

## 5. Governance and privileges

### 5.1 The complete list of privileged actions

The contract has exactly one privileged capability:

| Action | Who | Bounded by |
|---|---|---|
| `mint(to, amount)` | owner | `MAX_SUPPLY` |

Ownership itself can be transferred (`transferOwnership` + `acceptOwnership`) or
permanently abandoned (`renounceOwnership`), both restricted to the current owner.

### 5.2 What the owner deliberately cannot do

This list matters more than the previous one. The owner **cannot**:

- transfer or seize tokens belonging to another account;
- freeze, blacklist or otherwise block an account;
- pause transfers;
- burn another account's tokens;
- raise the supply cap;
- change the name, symbol or decimals;
- upgrade or replace the contract logic.

Each of these is a capability found in many token contracts and each is a documented
rug-pull vector. Omitting them is a design decision: the smallest privileged surface
that still allows a supply policy to be executed.

### 5.3 Two-step ownership transfer

The contract inherits `Ownable2Step` rather than `Ownable`. Ownership moves in two
transactions: the current owner nominates a successor, and the successor must call
`acceptOwnership()` from that address to complete the handover.

The failure this prevents is concrete and irreversible: with single-step `Ownable`,
transferring ownership to a mistyped or non-existent address permanently destroys the
ability to mint. Requiring the recipient to sign proves the address is controlled by
someone before any privilege moves.

### 5.4 Renouncing ownership

`renounceOwnership()` sets the owner to the zero address. After that call no further
tokens can ever be minted and the supply becomes permanently fixed at whatever it was.
This is the intended end state once distribution is complete: the contract becomes
fully autonomous, with no privileged party at all.

---

## 6. Security posture

| Area | Approach |
|---|---|
| Base implementation | OpenZeppelin Contracts v5 — audited and widely deployed — rather than a hand-rolled ERC-20. |
| Arithmetic | Solidity 0.8.x reverts on overflow and underflow by default; no `unchecked` blocks are used. |
| Reentrancy | The token performs no external calls and holds no ether, so there is no reentrancy surface. |
| Access control | A single `onlyOwner` function, plus the two-step ownership functions. |
| Upgradeability | None. The deployed bytecode is final, so the audit surface is what you read. |
| `selfdestruct` / `delegatecall` | Neither appears in the contract. |
| Testing | 17 automated tests covering the ERC-20 surface and every failure path of the privileged functions. |
| Transparency | Source verified on BscScan, so the published code can be checked against the deployed bytecode. |
| Key management | Deployment key kept out of the repository, in a git-ignored `.env` or Hardhat's encrypted keystore. |

### Known accepted limitation: the ERC-20 approve race

`approve()` inherits the standard's well-known front-running weakness: changing a
non-zero allowance to another non-zero value can be sandwiched by the spender, who may
spend both the old and the new allowance. This is a property of the ERC-20 standard
itself, not of this implementation.

It is accepted rather than patched, because the usual "fix" — reverting on non-zero
to non-zero changes — breaks compatibility with wallets and DEXs that assume standard
behaviour. The mitigation is the conventional one: set the allowance to zero before
setting a new value, or use the exact amount needed per operation.

---

## 7. Roadmap

| Stage | Content | Status |
|---|---|---|
| 1 | Contract, tests, testnet deployment, source verification | current scope |
| 2 | Renounce ownership once distribution is complete, freezing the supply permanently | end state |

Stage 2 needs no code change: `renounceOwnership()` is already part of the contract, and
after it is called the supply is frozen for good.

---

## 8. Disclaimer

Token42 is a student project deployed on a **test network**. It has no monetary value,
is not an investment, is not backed by any asset, and is not offered for sale. The
tokens used to pay for gas (tBNB) are themselves valueless test coins obtained from a
public faucet. Nothing in this document is financial advice.
