# Authorized

Owner / admin / operator access control for Solidity contracts, built on
OpenZeppelin's audited `Ownable2Step` and `AccessControl`.

- **Owner:** the deployer. Adds and removes admins. Hands ownership over in two steps.
- **Admins:** add and remove operators.
- **Operators:** can call functions marked `onlyAuthorizedOperator`.
- One address holds one role.

Install:

```shell
npm install @privylabs/authorized @openzeppelin/contracts
yarn add @privylabs/authorized @openzeppelin/contracts
```

Usage:

```solidity
import { Authorized } from "@privylabs/authorized/contracts/Authorized.sol";

contract MyContract is Authorized {
    function foo(string calldata _var) external onlyAuthorizedOperator {
        // ...
    }

    function bar() external onlyAuthorizedAdmin {
        // ...
    }
}
```

Manage admins (owner only):

```solidity
setAuthorizedAdmin(address _admin, bool status)
```

Manage operators (owner or admin):

```solidity
setAuthorizedOperator(address _operator, bool status)
```

Transfer ownership in two steps:

```solidity
transferOwnership(newOwner); // called by the current owner
acceptOwnership();           // called by newOwner
```

Modifiers: `onlyOwner`, `onlyAuthorizedAdmin` (owner or admin) and
`onlyAuthorizedOperator` (owner, admin or operator).

Upgrading from 1.x: see [CHANGELOG.md](./CHANGELOG.md).

## Development

```shell
yarn install
yarn test
```
