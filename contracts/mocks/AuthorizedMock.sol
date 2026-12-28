// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

import { Authorized } from "../Authorized.sol";

/// @dev Test-only contract. Not published to npm.
contract AuthorizedMock is Authorized {
    uint256 public adminCalls;
    uint256 public operatorCalls;

    bytes32 public constant EXTRA_ROLE = keccak256("EXTRA_ROLE");

    function adminOnly() external onlyAuthorizedAdmin {
        adminCalls++;
    }

    function operatorOnly() external onlyAuthorizedOperator {
        operatorCalls++;
    }
}
