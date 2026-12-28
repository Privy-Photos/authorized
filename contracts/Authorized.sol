// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Ownable2Step } from "@openzeppelin/contracts/access/Ownable2Step.sol";
import { AccessControl } from "@openzeppelin/contracts/access/AccessControl.sol";
import { IAuthorized } from "./interfaces/IAuthorized.sol";

/// @title Authorized
/// @notice Owner / admin / operator roles built on OpenZeppelin's audited
/// Ownable2Step (two-step ownership handover) and AccessControl (role storage).
/// @dev Rules this package adds on top of OpenZeppelin:
///  - one address holds one role: the owner, an admin and an operator are always different addresses
///  - only the owner adds or removes admins
///  - the owner or an admin adds or removes operators
///  - admin and operator roles change only through `setAuthorizedAdmin` and
///    `setAuthorizedOperator`, so the rules above can't be skipped with `grantRole`
abstract contract Authorized is IAuthorized, Ownable2Step, AccessControl {
    /// @notice Role id for authorized admins
    bytes32 public constant AUTHORIZED_ADMIN_ROLE = keccak256("AUTHORIZED_ADMIN_ROLE");

    /// @notice Role id for authorized operators
    bytes32 public constant AUTHORIZED_OPERATOR_ROLE = keccak256("AUTHORIZED_OPERATOR_ROLE");

    /// @notice The deployer becomes the owner
    constructor() Ownable(msg.sender) {}

    /// @dev Modifier to ensure caller is the owner or an authorized admin
    modifier onlyAuthorizedAdmin() {
        address sender = _msgSender();
        if (sender != owner() && !hasRole(AUTHORIZED_ADMIN_ROLE, sender)) {
            revert Unauthorized();
        }
        _;
    }

    /// @dev Modifier to ensure caller is the owner, an authorized admin or an authorized operator
    modifier onlyAuthorizedOperator() {
        address sender = _msgSender();
        if (
            sender != owner() &&
            !hasRole(AUTHORIZED_ADMIN_ROLE, sender) &&
            !hasRole(AUTHORIZED_OPERATOR_ROLE, sender)
        ) {
            revert Unauthorized();
        }
        _;
    }

    /// @inheritdoc IAuthorized
    /// @dev Starts a two-step transfer. The new owner must call `acceptOwnership()`.
    /// address(0) cancels a pending transfer.
    function transferOwnership(address newOwner)
        public
        virtual
        override(IAuthorized, Ownable2Step)
        onlyOwner
    {
        if (newOwner != address(0)) {
            /// check if address is not the same as owner
            require(newOwner != owner(), "Authorized System: New owner cannot be the same as old owner");
            /// one address, one role
            require(!hasRole(AUTHORIZED_OPERATOR_ROLE, newOwner), "Authorized System: New owner cannot be an operator");
            require(!hasRole(AUTHORIZED_ADMIN_ROLE, newOwner), "Authorized System: New owner cannot be an admin");
        }
        super.transferOwnership(newOwner);
    }

    /// @inheritdoc IAuthorized
    /// @dev Checks the role rule again, since roles may have changed after the transfer started.
    function acceptOwnership() public virtual override(IAuthorized, Ownable2Step) {
        address sender = _msgSender();
        if (sender != pendingOwner()) {
            revert Unauthorized();
        }
        require(!hasRole(AUTHORIZED_OPERATOR_ROLE, sender), "Authorized System: New owner cannot be an operator");
        require(!hasRole(AUTHORIZED_ADMIN_ROLE, sender), "Authorized System: New owner cannot be an admin");
        super.acceptOwnership();
    }

    /// @notice Disabled: renouncing would leave admins with no one to manage them.
    /// @dev Override in your contract if you need it.
    function renounceOwnership() public virtual override onlyOwner {
        revert Unauthorized();
    }

    /// @inheritdoc IAuthorized
    function setAuthorizedAdmin(address _admin, bool status) public virtual onlyOwner {
        /// check if address is not null
        require(_admin != address(0), "Authorized System: Admin address cannot be null");
        /// one address, one role
        require(_admin != owner(), "Authorized System: Admin cannot be the owner");
        require(!hasRole(AUTHORIZED_OPERATOR_ROLE, _admin), "Authorized System: Admin cannot be an operator");

        /// update the admin status
        if (status) {
            _grantRole(AUTHORIZED_ADMIN_ROLE, _admin);
        } else {
            _revokeRole(AUTHORIZED_ADMIN_ROLE, _admin);
        }
        emit SetAdmin(_admin, status);
    }

    /// @inheritdoc IAuthorized
    function setAuthorizedOperator(address _operator, bool status) public virtual onlyAuthorizedAdmin {
        /// check if address is not null
        require(_operator != address(0), "Authorized System: Operator address cannot be null");
        /// one address, one role
        require(_operator != owner(), "Authorized System: Operator cannot be the owner");
        require(!hasRole(AUTHORIZED_ADMIN_ROLE, _operator), "Authorized System: Operator cannot be an admin");

        /// update the operator status
        if (status) {
            _grantRole(AUTHORIZED_OPERATOR_ROLE, _operator);
        } else {
            _revokeRole(AUTHORIZED_OPERATOR_ROLE, _operator);
        }
        emit SetOperator(_operator, status);
    }

    /// @dev Admin and operator roles change only through the setters above.
    function grantRole(bytes32 role, address account) public virtual override {
        _requireNotAuthorizedRole(role);
        super.grantRole(role, account);
    }

    /// @dev Admin and operator roles change only through the setters above.
    function revokeRole(bytes32 role, address account) public virtual override {
        _requireNotAuthorizedRole(role);
        super.revokeRole(role, account);
    }

    /// @inheritdoc IAuthorized
    function getAuthorizedAdmin(address _admin) public view virtual returns (bool) {
        return hasRole(AUTHORIZED_ADMIN_ROLE, _admin);
    }

    /// @inheritdoc IAuthorized
    function getAuthorizedOperator(address _operator) public view virtual returns (bool) {
        return hasRole(AUTHORIZED_OPERATOR_ROLE, _operator);
    }

    /// @inheritdoc IAuthorized
    function getOwner() public view virtual returns (address) {
        return owner();
    }

    /// @inheritdoc IAuthorized
    function getPendingOwner() public view virtual returns (address) {
        return pendingOwner();
    }

    /// @dev Reverts with this package's `Unauthorized` error instead of Ownable's.
    function _checkOwner() internal view virtual override {
        if (owner() != _msgSender()) {
            revert Unauthorized();
        }
    }

    function _requireNotAuthorizedRole(bytes32 role) private pure {
        if (role == AUTHORIZED_ADMIN_ROLE || role == AUTHORIZED_OPERATOR_ROLE) {
            revert Unauthorized();
        }
    }
}
