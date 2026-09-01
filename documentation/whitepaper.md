# Avivien42 (AVI42) — Whitepaper

**Version 1.0 — 42 School "Tokenizer" project**

---

## 1. Abstract

Avivien42 (`AVI42`) is a fungible ERC-20 token deployed on the Ethereum Sepolia test network. It
is an **educational asset**: it exists to demonstrate the full lifecycle of a token —
design, implementation, testing, deployment, source verification and usage — and it
carries no monetary value and makes no financial promise.

Within the 42 community, AVI42 is intended as a **peer-recognition unit**: a
transferable, countable way to acknowledge help given between students, backed by a
supply policy that cannot be silently changed.

---

## 2. Why this token exists

Recognition inside a peer-learning community is normally informal and leaves no trace.
A token turns it into something with three properties that a "thank you" does not have:

1. **Scarce.** The supply is fixed at 1,000 and can never grow, so an acknowledgement
   costs the giver something that cannot be printed back.
2. **Transferable.** It can be passed on, so recognition can propagate.
3. **Auditable.** Every transfer is a public, permanent event on the chain.

The point is not the token's price — it has none. The point is that these three
properties are enforced by code rather than by trust in an administrator.

---

## 3. Token specification

| Property | Value |
|---|---|
| Name | Avivien42 |
| Symbol | AVI42 |
| Decimals | 18 |
| Standard | BEP-20 (ERC-20 compatible) |
| Total supply | 1,000 AVI42 (fixed) |
| Minting | none - the contract has no mint function |
| Chain | Ethereum Sepolia (chain id 11155111) |
| Contract | `0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b` |
| Explorer | https://sepolia.etherscan.io/token/0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b |
| Source | verified on Etherscan, Blockscout and Sourcify |

The contract also implements `getOwner()`, the single function BEP-20 adds on top of
ERC-20, so the identical source is conformant on BNB Smart Chain as well. The choice of
chain is therefore a deployment detail, not a property of the token.

The project constraint that the token must contain "42" is satisfied by the name, which
leaves the supply free to be chosen on its merits rather than on a theme.

---

## 4. Supply policy

### 4.1 A fixed supply, not a capped one

The entire supply - `TOTAL_SUPPLY`, 1,000 AVI42 - is minted once, inside the
constructor, to the address passed as `initialOwner`. After that transaction the
contract contains **no code path that can create a token**. There is no `mint`
function, no owner-only issuance, no cap to be raised later, because there is nothing
left to cap.

This is stronger than the usual "capped supply" arrangement, and the difference is
worth stating precisely. A cap bounds how much a holder's share can be diluted; it does
not prevent dilution, and it still requires trusting that the key holding the mint
privilege is neither malicious nor stolen. Removing the function removes the trust
assumption entirely: the number in the source is the number that will exist for as long
as Ethereum Sepolia does.

`TOTAL_SUPPLY` is declared as a Solidity `constant`, so it is inlined into the bytecode
at compile time. There is no storage slot holding it and therefore no way to write a new
value into it. The contract is not upgradeable and sits behind no proxy.

The accepted cost: if more tokens were ever needed, none could be issued - a new
contract would have to be deployed, with a new address, and holders would have to choose
to migrate. For a token whose whole supply policy is a compile-time constant, that is
the intended behaviour rather than a limitation.

### 4.2 Genesis distribution

100% of the supply is created in the deployment transaction and credited to the initial
owner, who then distributes it by ordinary `transfer` calls. Every subsequent movement
is a public transfer between accounts rather than an issuance event, which means the
question "where did these tokens come from?" has exactly one answer for every token in
existence: the mint in the constructor, visible on the explorer as a `Transfer` from the
zero address.

### 4.3 Deflation

Any holder may call `burn(amount)` to permanently destroy their own tokens, which lowers
`totalSupply()`. Because nothing can be minted, burning is strictly one-directional: the
supply can only ever go down, and any burn is irreversible.

`burn` is the only way tokens leave circulation, and it always acts on the caller's own
balance: the account to debit is `msg.sender`, not a parameter. OpenZeppelin's
`ERC20Burnable` extension is deliberately not inherited, because it would also expose
`burnFrom(account, amount)` - a way for an approved spender to destroy somebody else's
tokens. That function is useful to bridges and redemption contracts; this token has no
such integrations, so the capability is simply absent from the contract.

---

## 5. Governance and privileges

### 5.1 The complete list of privileged actions

There is none. The contract contains no `onlyOwner` function, so the owner has no
capability over the token that any other address does not also have.

What remains attached to the owner role is the role itself: it can be handed over
(`transferOwnership` + `acceptOwnership`) or dropped (`renounceOwnership`). Neither
affects a single balance.

### 5.2 Why an owner exists at all

BEP-20 extends the ERC-20 interface with one function, `getOwner()`, which identifies
the account that issued the token. Being that on-chain label is the entire purpose of
the owner role in this contract, and the contract implements `getOwner()` explicitly for
standard conformance alongside OpenZeppelin's `owner()`.

Keeping the role for identification while giving it no powers is a deliberate split: the
information ("who issued this?") is useful to holders and to explorers, while the
authority that usually travels with it is exactly what this token is designed not to
have.

### 5.3 What the owner deliberately cannot do

This is the list that matters. The owner **cannot**:

- mint new tokens - the function does not exist;
- transfer or seize tokens belonging to another account;
- freeze, blacklist or otherwise block an account;
- pause transfers;
- burn another account's tokens;
- change the total supply, the name, the symbol or the decimals;
- upgrade or replace the contract logic.

Each of these is a capability found in many token contracts and each is a documented
rug-pull vector. The practical consequence is that a compromised owner key is not a
token-level incident: an attacker who steals it gains the ability to relabel the issuer
and nothing else.

### 5.4 Two-step ownership transfer

The contract inherits `Ownable2Step` rather than `Ownable`. Ownership moves in two
transactions: the current owner nominates a successor, and the successor must call
`acceptOwnership()` from that address to complete the handover.

The failure this prevents is small but permanent: with single-step `Ownable`, a mistyped
address instantly becomes the recorded issuer of the token, and since nobody controls it
the label can never be corrected. Requiring the recipient to sign proves the address is
controlled by someone before the role moves. The stakes are lower here than in a
contract where the owner holds real privileges - which is precisely why paying one extra
transaction for correctness costs nothing.

### 5.5 Renouncing ownership

`renounceOwnership()` sets the owner to the zero address, after which `getOwner()`
returns `0x0` and the token has no nominal issuer. Nothing else changes: transfers,
approvals and burns are unaffected, because none of them consults the owner.

It is available as a way to state on-chain that the issuer has stepped away, and it is
harmless precisely because the role it abandons carries no power.

---

## 6. Security posture

| Area | Approach |
|---|---|
| Base implementation | OpenZeppelin Contracts v5 — audited and widely deployed — rather than a hand-rolled ERC-20. |
| Arithmetic | Solidity 0.8.x reverts on overflow and underflow by default; no `unchecked` blocks are used. |
| Reentrancy | The token performs no external calls and holds no ether, so there is no reentrancy surface. |
| Access control | No `onlyOwner` function at all. The owner role is a BEP-20 `getOwner()` label with no authority; only the two-step ownership handover is restricted to it. |
| Upgradeability | None. The deployed bytecode is final, so the audit surface is what you read. |
| `selfdestruct` / `delegatecall` | Neither appears in the contract. |
| Testing | 18 automated tests covering the ERC-20 surface, every failure path, the fixed supply and the absence of any mint or burnFrom entry point. |
| Transparency | Source verified on three independent explorers (Etherscan, Blockscout, Sourcify), so the published code can be checked against the deployed bytecode without trusting any single one of them. |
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
| 2 | Distribution of the 1,000 tokens by ordinary transfers | after deployment |
| 3 | Optionally renounce ownership, leaving the token with no nominal issuer | end state |

There is deliberately no stage in which the token gains new capabilities. The supply was
already final the moment the deployment transaction was mined, and stage 3 needs no code
change - `renounceOwnership()` is inherited and simply clears the issuer label.

---

## 8. Disclaimer

Avivien42 is a student project deployed on a **test network**. It has no monetary value,
is not an investment, is not backed by any asset, and is not offered for sale. The
coins used to pay for gas (Sepolia ETH) are themselves valueless test coins obtained
from a public faucet. Nothing in this document is financial advice.
