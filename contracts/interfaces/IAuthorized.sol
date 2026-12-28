// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

/// @notice Owner / admin / operator access control.
/// @dev Ownership events (`OwnershipTransferStarted`, `OwnershipTransferred`) come from
/// OpenZeppelin's Ownable2Step, which `Authorized` inherits.
interface IAuthorized {

    /// @notice Generic error when a user attempts to access a feature/function without proper access
    error Unauthorized();

    /// @notice Event emitted when an admin is added (`status` true) or removed (`status` false)
    event SetAdmin(address indexed admin, bool status);

    /// @notice Event emitted when an operator is added (`status` true) or removed (`status` false)
    event SetOperator(address indexed operator, bool status);

    /// @notice Event emmited when a new authOperator is added
    event SetAuthOperator(address indexed authOperator);

    /// @notice Start transferring ownership of the contract to `newOwner`.
    /// @dev Two steps: `newOwner` must call `acceptOwnership()` to finish.
    /// Passing address(0) cancels a pending transfer.
    /// @param newOwner The address to transfer ownership to.
    function transferOwnership(address newOwner) external;

    /// @notice Accept a pending ownership transfer. Only callable by the pending owner.
    function acceptOwnership() external;

    /// @notice Add or remove an authorized admin. Only callable by the owner.
    /// @param _admin address of the admin
    /// @param status status of the admin
    function setAuthorizedAdmin(address _admin, bool status) external;

    /// @notice Add or remove an authorized operator. Callable by the owner or an admin.
    /// @param _operator address of the operator
    /// @param status status of the operator
    function setAuthorizedOperator(address _operator, bool status) external;

    /// @notice Get the status of an admin
    /// @param _admin address of the admin
    /// @return status of the admin
    function getAuthorizedAdmin(address _admin) external view returns (bool);

    /// @notice Get the status of an operator
    /// @param _operator address of the operator
    /// @return status of the operator
    function getAuthorizedOperator(address _operator) external view returns (bool);

    /// @notice Get the owner
    function getOwner() external view returns (address);

    /// @notice Get the pending owner, or address(0) if no transfer is pending
    function getPendingOwner() external view returns (address);
}
