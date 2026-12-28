# Changelog

## 2.0.0

Breaking release. `Authorized` is now built on OpenZeppelin's audited
`Ownable2Step` and `AccessControl` (`@openzeppelin/contracts` ^5.0.0, now a peer
dependency). The function names and modifiers stay the same.

### Security fixes

- **Two-step ownership transfer.** `transferOwnership(newOwner)` now only proposes
  the new owner. Ownership moves when `newOwner` calls `acceptOwnership()`. A typo or
  an address that can't make calls no longer loses ownership. `transferOwnership(address(0))`
  cancels a pending transfer.
- **Operator check on the right address.** 1.2.1 checked `authorizedOperators[owner]`
  (the current owner). The check now looks at `newOwner`, and runs again when the
  transfer is accepted.
- **Only the owner manages admins.** `setAuthorizedAdmin` is now `onlyOwner`. In 1.2.1
  any admin could add admins or remove other admins. Admins still manage operators.

### Added

- `acceptOwnership()` and `getPendingOwner()` (also `owner()` and `pendingOwner()` from OpenZeppelin).
- Ownership events from OpenZeppelin: `OwnershipTransferStarted` and `OwnershipTransferred`.
- `AUTHORIZED_ADMIN_ROLE` and `AUTHORIZED_OPERATOR_ROLE` role ids.
- Test suite (Hardhat, `yarn test`).

### Changed

- `SetAdmin(address indexed admin, bool status)` and
  `SetOperator(address indexed operator, bool status)` now say whether access was
  given (`true`) or taken away (`false`). Indexers listening for the 1.x signatures need updating.
- One address, one role: the owner can no longer be made an admin or operator, and an
  admin or operator can't become owner.
- `grantRole` and `revokeRole` revert with `Unauthorized()` for the admin and operator
  roles, so the rules above can't be bypassed. Other roles you define work as normal
  AccessControl roles. Admins and operators can still `renounceRole` their own role.
- `renounceOwnership()` (inherited from OpenZeppelin) is disabled and reverts with
  `Unauthorized()`. Override it if you need it.
- Non-owner calls to `onlyOwner` functions revert with this package's `Unauthorized()`
  error, as before.
- Minimum Solidity version is now `^0.8.20` (required by OpenZeppelin 5).

### Upgrading

- **Storage layout changed.** Roles are stored in OpenZeppelin's `AccessControl` and
  `Ownable` slots instead of 1.x's own `owner` and mappings. Don't use 2.0.0 to upgrade
  a proxy that was deployed with 1.x.
- **Deployed 1.2.1 contracts are unaffected.** The package is compiled into your
  contract, so existing deployments keep working as they are. Only new deployments
  built with 2.0.0 get the new behaviour.
