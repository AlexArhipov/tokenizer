// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/**
 * @title Token42
 * @notice A BEP-20 / ERC-20 compatible token built for the 42 School "Tokenizer" project.
 *
 * @dev Design decisions (explained in detail in README.md):
 *
 *  - The token inherits from the audited OpenZeppelin implementation instead of
 *    reimplementing the ERC-20 interface by hand. Rewriting a standard from scratch
 *    is how most token bugs are introduced; reusing a reviewed implementation is the
 *    safer engineering choice.
 *
 *  - BEP-20 is byte-for-byte compatible with ERC-20, so the same contract is valid on
 *    both BNB Smart Chain and any EVM chain.
 *
 *  - The supply is hard capped at MAX_SUPPLY. The cap is a compile-time constant and is
 *    enforced inside mint(), so not even the owner can inflate the supply past it.
 *
 *  - Privileged actions use Ownable2Step rather than Ownable: transferring ownership
 *    requires the new owner to explicitly accept it. This makes it impossible to lose
 *    control of the contract by mistyping an address.
 *
 *  - Holders can burn their own tokens (ERC20Burnable). The owner cannot burn or move
 *    somebody else's balance: there is no blacklist, no forced transfer and no pause.
 */
contract Token42 is ERC20, ERC20Burnable, Ownable2Step {
    /// @notice Absolute upper bound on the total supply: 42,000,000 tokens (18 decimals).
    /// @dev Declared as a constant so that it is baked into the bytecode and can never change.
    uint256 public constant MAX_SUPPLY = 42_000_000 * 10 ** 18;

    /// @notice Amount minted to the deployer when the contract is created: 4,200,000 tokens.
    uint256 public constant INITIAL_SUPPLY = 4_200_000 * 10 ** 18;

    /// @notice Emitted whenever the owner mints new tokens.
    /// @param to The account that received the newly created tokens.
    /// @param amount The number of tokens created, in the smallest unit (wei-like).
    event TokensMinted(address indexed to, uint256 amount);

    /// @dev Raised when a mint would push the total supply above MAX_SUPPLY.
    /// @param requested The supply that the mint would have resulted in.
    /// @param cap The maximum supply allowed by the contract.
    error MaxSupplyExceeded(uint256 requested, uint256 cap);

    /**
     * @param initialOwner The address that receives the initial supply and the owner role.
     *                     Passed in explicitly (instead of defaulting to msg.sender) so the
     *                     deployment script can assign the owner role to an account other
     *                     than the one that pays for the deployment.
     */
    constructor(address initialOwner) ERC20("Token42", "T42") Ownable(initialOwner) {
        // _mint is the internal OpenZeppelin primitive; it emits the standard Transfer
        // event from the zero address, which is what block explorers index as a mint.
        _mint(initialOwner, INITIAL_SUPPLY);
        emit TokensMinted(initialOwner, INITIAL_SUPPLY);
    }

    /**
     * @notice Creates new tokens and credits them to `to`.
     * @dev Restricted to the owner and bounded by MAX_SUPPLY.
     * @param to The recipient of the newly created tokens.
     * @param amount The number of tokens to create, in the smallest unit.
     */
    function mint(address to, uint256 amount) external onlyOwner {
        uint256 newSupply = totalSupply() + amount;
        if (newSupply > MAX_SUPPLY) {
            revert MaxSupplyExceeded(newSupply, MAX_SUPPLY);
        }

        // _mint already rejects the zero address, so no extra check is needed here.
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }

    /**
     * @notice The number of tokens that may still be minted before the cap is reached.
     * @return The remaining mintable amount, in the smallest unit.
     */
    function remainingMintableSupply() external view returns (uint256) {
        return MAX_SUPPLY - totalSupply();
    }
}
