import { expect } from "chai";
import { ethers } from "hardhat";

const ZERO = ethers.ZeroAddress;

describe("Authorized", () => {
  async function deploy() {
    const [owner, admin, operator, other, newOwner] = await ethers.getSigners();
    const c = await ethers.deployContract("AuthorizedMock");
    return { c, owner, admin, operator, other, newOwner };
  }

  describe("deployment", () => {
    it("makes the deployer the owner, with no pending owner", async () => {
      const { c, owner } = await deploy();
      expect(await c.getOwner()).to.equal(owner.address);
      expect(await c.owner()).to.equal(owner.address);
      expect(await c.getPendingOwner()).to.equal(ZERO);
    });
  });

  describe("two-step ownership", () => {
    it("only starts the transfer; the new owner must accept", async () => {
      const { c, owner, newOwner } = await deploy();
      await expect(c.transferOwnership(newOwner.address))
        .to.emit(c, "OwnershipTransferStarted")
        .withArgs(owner.address, newOwner.address);
      expect(await c.getOwner()).to.equal(owner.address);
      expect(await c.getPendingOwner()).to.equal(newOwner.address);

      await expect(c.connect(newOwner).acceptOwnership())
        .to.emit(c, "OwnershipTransferred")
        .withArgs(owner.address, newOwner.address);
      expect(await c.getOwner()).to.equal(newOwner.address);
      expect(await c.getPendingOwner()).to.equal(ZERO);
    });

    it("rejects accept from anyone but the pending owner", async () => {
      const { c, newOwner, other } = await deploy();
      await c.transferOwnership(newOwner.address);
      await expect(c.connect(other).acceptOwnership()).to.be.revertedWithCustomError(c, "Unauthorized");
    });

    it("lets the owner cancel with address(0)", async () => {
      const { c, owner, newOwner } = await deploy();
      await c.transferOwnership(newOwner.address);
      await c.transferOwnership(ZERO);
      expect(await c.getPendingOwner()).to.equal(ZERO);
      await expect(c.connect(newOwner).acceptOwnership()).to.be.revertedWithCustomError(c, "Unauthorized");
      expect(await c.getOwner()).to.equal(owner.address);
    });

    it("only the owner can start a transfer", async () => {
      const { c, admin, other } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await expect(c.connect(admin).transferOwnership(other.address)).to.be.revertedWithCustomError(
        c,
        "Unauthorized"
      );
    });

    it("rejects the current owner as new owner", async () => {
      const { c, owner } = await deploy();
      await expect(c.transferOwnership(owner.address)).to.be.revertedWith(
        "Authorized System: New owner cannot be the same as old owner"
      );
    });

    it("rejects an operator as new owner (checks newOwner, not the old owner)", async () => {
      const { c, operator } = await deploy();
      await c.setAuthorizedOperator(operator.address, true);
      await expect(c.transferOwnership(operator.address)).to.be.revertedWith(
        "Authorized System: New owner cannot be an operator"
      );
    });

    it("rejects an admin as new owner", async () => {
      const { c, admin } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await expect(c.transferOwnership(admin.address)).to.be.revertedWith(
        "Authorized System: New owner cannot be an admin"
      );
    });

    it("re-checks roles at accept time", async () => {
      const { c, newOwner } = await deploy();
      await c.transferOwnership(newOwner.address);
      await c.setAuthorizedOperator(newOwner.address, true);
      await expect(c.connect(newOwner).acceptOwnership()).to.be.revertedWith(
        "Authorized System: New owner cannot be an operator"
      );
    });

    it("disables renounceOwnership", async () => {
      const { c, owner } = await deploy();
      await expect(c.renounceOwnership()).to.be.revertedWithCustomError(c, "Unauthorized");
      expect(await c.getOwner()).to.equal(owner.address);
    });

    it("hands owner-only powers to the new owner", async () => {
      const { c, owner, newOwner, admin } = await deploy();
      await c.transferOwnership(newOwner.address);
      await c.connect(newOwner).acceptOwnership();
      await expect(c.setAuthorizedAdmin(admin.address, true)).to.be.revertedWithCustomError(c, "Unauthorized");
      await c.connect(newOwner).setAuthorizedAdmin(admin.address, true);
      expect(await c.getAuthorizedAdmin(admin.address)).to.equal(true);
      // the old owner has no role left
      await expect(c.connect(owner).adminOnly()).to.be.revertedWithCustomError(c, "Unauthorized");
    });
  });

  describe("admins", () => {
    it("owner adds and removes admins, with status in the event", async () => {
      const { c, admin } = await deploy();
      await expect(c.setAuthorizedAdmin(admin.address, true))
        .to.emit(c, "SetAdmin")
        .withArgs(admin.address, true);
      expect(await c.getAuthorizedAdmin(admin.address)).to.equal(true);
      await expect(c.setAuthorizedAdmin(admin.address, false))
        .to.emit(c, "SetAdmin")
        .withArgs(admin.address, false);
      expect(await c.getAuthorizedAdmin(admin.address)).to.equal(false);
    });

    it("admins cannot add or remove admins", async () => {
      const { c, admin, other } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await c.setAuthorizedAdmin(other.address, true);
      await expect(c.connect(admin).setAuthorizedAdmin(other.address, false)).to.be.revertedWithCustomError(
        c,
        "Unauthorized"
      );
      await expect(c.connect(admin).setAuthorizedAdmin(admin.address, false)).to.be.revertedWithCustomError(
        c,
        "Unauthorized"
      );
    });

    it("rejects zero address, the owner and operators", async () => {
      const { c, owner, operator } = await deploy();
      await expect(c.setAuthorizedAdmin(ZERO, true)).to.be.revertedWith(
        "Authorized System: Admin address cannot be null"
      );
      await expect(c.setAuthorizedAdmin(owner.address, true)).to.be.revertedWith(
        "Authorized System: Admin cannot be the owner"
      );
      await c.setAuthorizedOperator(operator.address, true);
      await expect(c.setAuthorizedAdmin(operator.address, true)).to.be.revertedWith(
        "Authorized System: Admin cannot be an operator"
      );
    });
  });

  describe("operators", () => {
    it("owner and admins add and remove operators, with status in the event", async () => {
      const { c, admin, operator, other } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await expect(c.connect(admin).setAuthorizedOperator(operator.address, true))
        .to.emit(c, "SetOperator")
        .withArgs(operator.address, true);
      await c.setAuthorizedOperator(other.address, true);
      expect(await c.getAuthorizedOperator(operator.address)).to.equal(true);
      await expect(c.connect(admin).setAuthorizedOperator(operator.address, false))
        .to.emit(c, "SetOperator")
        .withArgs(operator.address, false);
      expect(await c.getAuthorizedOperator(operator.address)).to.equal(false);
    });

    it("operators and others cannot manage operators", async () => {
      const { c, operator, other } = await deploy();
      await c.setAuthorizedOperator(operator.address, true);
      await expect(c.connect(operator).setAuthorizedOperator(other.address, true)).to.be.revertedWithCustomError(
        c,
        "Unauthorized"
      );
      await expect(c.connect(other).setAuthorizedOperator(other.address, true)).to.be.revertedWithCustomError(
        c,
        "Unauthorized"
      );
    });

    it("rejects zero address, the owner and admins", async () => {
      const { c, owner, admin } = await deploy();
      await expect(c.setAuthorizedOperator(ZERO, true)).to.be.revertedWith(
        "Authorized System: Operator address cannot be null"
      );
      await expect(c.setAuthorizedOperator(owner.address, true)).to.be.revertedWith(
        "Authorized System: Operator cannot be the owner"
      );
      await c.setAuthorizedAdmin(admin.address, true);
      await expect(c.setAuthorizedOperator(admin.address, true)).to.be.revertedWith(
        "Authorized System: Operator cannot be an admin"
      );
    });
  });

  describe("modifiers", () => {
    it("onlyAuthorizedAdmin allows owner and admins only", async () => {
      const { c, admin, operator, other } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await c.setAuthorizedOperator(operator.address, true);
      await c.adminOnly();
      await c.connect(admin).adminOnly();
      expect(await c.adminCalls()).to.equal(2n);
      await expect(c.connect(operator).adminOnly()).to.be.revertedWithCustomError(c, "Unauthorized");
      await expect(c.connect(other).adminOnly()).to.be.revertedWithCustomError(c, "Unauthorized");
    });

    it("onlyAuthorizedOperator allows owner, admins and operators", async () => {
      const { c, admin, operator, other } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await c.setAuthorizedOperator(operator.address, true);
      await c.operatorOnly();
      await c.connect(admin).operatorOnly();
      await c.connect(operator).operatorOnly();
      expect(await c.operatorCalls()).to.equal(3n);
      await expect(c.connect(other).operatorOnly()).to.be.revertedWithCustomError(c, "Unauthorized");
    });
  });

  describe("AccessControl entry points", () => {
    it("grantRole and revokeRole can't touch the admin or operator roles", async () => {
      const { c, other } = await deploy();
      const ADMIN = await c.AUTHORIZED_ADMIN_ROLE();
      const OPERATOR = await c.AUTHORIZED_OPERATOR_ROLE();
      await expect(c.grantRole(ADMIN, other.address)).to.be.revertedWithCustomError(c, "Unauthorized");
      await expect(c.grantRole(OPERATOR, other.address)).to.be.revertedWithCustomError(c, "Unauthorized");
      await expect(c.revokeRole(ADMIN, other.address)).to.be.revertedWithCustomError(c, "Unauthorized");
      await expect(c.revokeRole(OPERATOR, other.address)).to.be.revertedWithCustomError(c, "Unauthorized");
    });

    it("other roles still follow normal AccessControl rules", async () => {
      const { c, other } = await deploy();
      const EXTRA = await c.EXTRA_ROLE();
      await expect(c.grantRole(EXTRA, other.address)).to.be.revertedWithCustomError(
        c,
        "AccessControlUnauthorizedAccount"
      );
    });

    it("an admin can renounce their own role", async () => {
      const { c, admin } = await deploy();
      await c.setAuthorizedAdmin(admin.address, true);
      await c.connect(admin).renounceRole(await c.AUTHORIZED_ADMIN_ROLE(), admin.address);
      expect(await c.getAuthorizedAdmin(admin.address)).to.equal(false);
    });
  });
});
