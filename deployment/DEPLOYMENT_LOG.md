# Deployment log — Avivien42 (AVI42)

## Network

| | |
|---|---|
| Network | Ethereum Sepolia |
| Chain ID | `11155111` |
| RPC endpoint | `https://ethereum-sepolia-rpc.publicnode.com` (public node) |
| Explorer | https://sepolia.etherscan.io |

## Contract

| | |
|---|---|
| Address | `0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b` |
| Token | Avivien42 (AVI42) |
| Decimals | 18 |
| Total supply | 1,000 AVI42 — fixed, no mint function |
| Owner | `0xbaA9A1D8AEe1D1DdF20706545584E24661b1859b` |
| Compiler | solc 0.8.28, optimizer enabled, 200 runs |

## Deployment transaction

| | |
|---|---|
| Tx hash | `0x94413a72bc78dc5b37b230d599a68d38d72aa990d5082e6b64bcf683cf335ff1` |
| Block | 11613535 |
| Timestamp | 2026-09-01 15:37:00 UTC |
| Status | success |
| Gas used | 725,966 |
| Gas price | 1.087 gwei |
| Cost | 0.000789462879715658 SepoliaETH |
| Deployer | `0xbaA9A1D8AEe1D1DdF20706545584E24661b1859b` |

Command:

```bash
npx hardhat run deployment/deploy.js --network sepolia
```

## Source verification

One command submits to three independent verifiers:

```bash
npx hardhat verify --network sepolia \
  0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b \
  0xbaA9A1D8AEe1D1DdF20706545584E24661b1859b
```

| Verifier | Result | Link |
|---|---|---|
| Etherscan | verified | https://sepolia.etherscan.io/address/0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b#code |
| Blockscout | verified | https://eth-sepolia.blockscout.com/address/0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b#code |
| Sourcify | verified | https://repo.sourcify.dev/contracts/full_match/11155111/0xc03b51037d62FDD8196265Ce0c4911B4C45DA91b/ |

Etherscan rejected the first attempt with `does not have bytecode`: its indexer had not
caught up with the chain yet. The identical command succeeded on the retry a minute
later. Blockscout and Sourcify accepted it immediately.

## Post-deployment checks

State read directly from the chain over RPC, not from the explorer UI:

- [x] `name()` → `Avivien42`
- [x] `symbol()` → `AVI42`
- [x] `decimals()` → `18`
- [x] `totalSupply()` → `1000.0`
- [x] `TOTAL_SUPPLY()` → `1000.0` — matches the constant in the source
- [x] `owner()` → the deployer
- [x] `getOwner()` → same value as `owner()`, BEP-20 getter works
- [x] `balanceOf(deployer)` → `1000.0` — the whole supply reached the owner
- [x] ABI contains no `mint` and no `burnFrom`
- [x] source verified on three explorers

## Operations performed after deployment

The token was exercised on the live network. Every one of these is permanently visible in
the contract's `Token Transfers` tab.

| Block | Amount | From → To | How |
|---|---|---|---|
| 11613535 | 1,000 AVI42 | `0x0` → deployer | mint in the constructor |
| 11613757 | 10 AVI42 | deployer → `0x298cCA70…9a2C` | MetaMask |
| 11613844 | 5 AVI42 | deployer → `0x298cCA70…9a2C` | `deployment/ops/transfer.js` |
| 11613860 | 42 AVI42 | deployer → `0x0` | `deployment/ops/burn.js` |

Resulting state:

```
totalSupply()  :  958 AVI42   <- live state, lowered by the burn
TOTAL_SUPPLY() : 1000 AVI42   <- constant in the bytecode, unchanged
deployer       :  943 AVI42
0x298cCA70…    :   15 AVI42
```

Two details worth pointing at during a review. The mint appears as a transfer *from* the
zero address and the burn as a transfer *to* it — that symmetry is how the ERC-20 standard
signals creation and destruction, and it is what block explorers index. And the two
transfers left `totalSupply` untouched: only the burn moved it, and nothing can move it
back up.

## Notes

**Why Sepolia and not BNB Smart Chain Testnet.** The subject leaves the chain free and
names ERC-20 on Ethereum as its first example. The BNB Chain faucet now requires a
minimum balance of real BNB on mainnet and was out of funds at deployment time, which
would have blocked both the deployment and the live demonstration. The reasoning is
written out in the root `README.md`.

**BSC remains one flag away.** `hardhat.config.js` still configures `bscTestnet`, and the
contract implements BEP-20's `getOwner()`. Deploying the identical source there requires
no change to the Solidity:

```bash
npx hardhat run deployment/deploy.js --network bscTestnet
npx hardhat verify --network bscTestnet <ADDRESS> <OWNER>
```

**Cost reference.** Measured on the in-process EVM, at 3 gwei:

| Operation | Gas | ≈ cost |
|---|---|---|
| deploy | 725,966 | 0.0022 |
| transfer | 51,591 | 0.00015 |
| burn | 33,837 | 0.00010 |
