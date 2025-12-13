import { assert } from "chai";
import {
  Provider,
  ProviderRegistry,
  Client,
  Receipt,
} from "@blockstack/clarity";

const getWallets = (provider: Provider) => {
  const anaylzer = provider.eval(
    "ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M.multi-sig-wallet",
    `
  (list (stx-get-balance ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M) (stx-get-balance ST1JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9) (stx-get-balance ST2JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9) (stx-get-balance (contract-of ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M.multi-sig-wallet)))
  `
  );
  return anaylzer;
};

class MultiSigWalletProvider extends Client {
  constructor(provider: Provider) {
    super(
      "ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M.multi-sig-wallet",
      "experiments/multi-sig-wallet.clar",
      provider
    );
  }

  async initialize(owners: string[], requiredConfirmations: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "initialize", args: [`(list ${owners.join(" ")})`, `u${requiredConfirmations}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }

  async submitTransaction(recipient: string, amount: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "submit-transaction", args: [`'${recipient}`, `u${amount}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }

  async confirmTransaction(txId: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "confirm-transaction", args: [`u${txId}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }

  async executeTransaction(txId: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "execute-transaction", args: [`u${txId}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }
}

describe("multi-sig wallet contract test suite", () => {
  let provider: Provider;
  let client: MultiSigWalletProvider;
  const owner1 = "ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M";
  const owner2 = "ST1JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9";
  const owner3 = "ST2JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9";
  const owners = [owner1, owner2, owner3];
  const nonOwner = "ST3JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9";

  before(async () => {
    provider = await ProviderRegistry.createProvider();
    client = new MultiSigWalletProvider(provider);
  });

  it("should have a valid syntax", async () => {
    await client.checkContract();
    await client.deployContract();
  });

  describe("with deployed contract", () => {
    beforeEach(async () => {
      await client.deployContract();
      const receipt = await client.initialize(owners, 2, owner1);
      assert.isTrue(receipt.success);
    });

    it("should allow an owner to submit a transaction", async () => {
      const receipt = await client.submitTransaction(nonOwner, 1000, owner1);
      assert.isTrue(receipt.success);
    });

    it("should not allow a non-owner to submit a transaction", async () => {
      const receipt = await client.submitTransaction(owner1, 1000, nonOwner);
      assert.isFalse(receipt.success);
    });

    it("should allow an owner to confirm a transaction", async () => {
        await client.submitTransaction(nonOwner, 1000, owner1);
        const receipt = await client.confirmTransaction(0, owner2);
        assert.isTrue(receipt.success);
    });

    it("should execute a transaction with enough confirmations", async () => {
        await client.submitTransaction(nonOwner, 1000, owner1);
        await client.confirmTransaction(0, owner1);
        await client.confirmTransaction(0, owner2);
        const receipt = await client.executeTransaction(0, owner3);
        assert.isTrue(receipt.success);
    });

    it("should not execute a transaction without enough confirmations", async () => {
        await client.submitTransaction(nonOwner, 1000, owner1);
        await client.confirmTransaction(0, owner1);
        const receipt = await client.executeTransaction(0, owner2);
        assert.isFalse(receipt.success);
    });

    it("should not execute a transaction twice", async () => {
        await client.submitTransaction(nonOwner, 1000, owner1);
        await client.confirmTransaction(0, owner1);
        await client.confirmTransaction(0, owner2);
        await client.executeTransaction(0, owner3);
        const receipt = await client.executeTransaction(0, owner1);
        assert.isFalse(receipt.success);
    });

  });

  after(async () => {
    await provider.close();
  });
});
