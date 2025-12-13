import { assert } from "chai";
import {
  Provider,
  ProviderRegistry,
  Client,
  Receipt,
} from "@blockstack/clarity";

class FlipCoinCommissionProvider extends Client {
  constructor(provider: Provider) {
    super(
      "ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M.flip-coin",
      "experiments/flip-coin.clar",
      provider
    );
  }

  async setCommissionFee(fee: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "set-commission-fee", args: [`u${fee}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }

  async flipCoinWithBet(height: number, betAmount: number, sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "flip-coin-with-bet", args: [`u${height}`, `u${betAmount}`] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }

  async withdrawFees(sender: string): Promise<Receipt> {
    const tx = this.createTransaction({
      method: { name: "withdraw-fees", args: [] },
    });
    await tx.sign(sender);
    return this.submitTransaction(tx);
  }
}

describe("flip coin commission contract test suite", () => {
  let provider: Provider;
  let client: FlipCoinCommissionProvider;
  const owner = "ST398K1WZTBVY6FE2YEHM6HP20VSNVSSPJTW0D53M";
  const user = "ST1JDEC841ZDWN9CKXKJMDQGP5TW1AM10B7EV0DV9";

  before(async () => {
    provider = await ProviderRegistry.createProvider();
    client = new FlipCoinCommissionProvider(provider);
  });

  it("should have a valid syntax", async () => {
    await client.checkContract();
    await client.deployContract();
  });

  describe("with deployed contract", () => {
    before(async () => {
      await client.deployContract();
    });

    it("should allow owner to set commission fee", async () => {
      const newFee = 2000;
      let receipt = await client.setCommissionFee(newFee, owner);
      assert.isTrue(receipt.success);
    });

    it("should not allow non-owner to set commission fee", async () => {
      const newFee = 3000;
      let receipt = await client.setCommissionFee(newFee, user);
      assert.isFalse(receipt.success);
    });

    it("should allow a user to flip a coin with a bet", async () => {
      const betAmount = 10000;
      const receipt = await client.flipCoinWithBet(1, betAmount, user);
      assert.isTrue(receipt.success);
    });

    it("should not allow a user to flip a coin with a bet lower than the commission", async () => {
        const newFee = 2000;
        await client.setCommissionFee(newFee, owner);
        const betAmount = 1000;
        const receipt = await client.flipCoinWithBet(1, betAmount, user);
        assert.isFalse(receipt.success);
    });

    it("should allow owner to withdraw fees", async () => {
      const betAmount = 10000;
      await client.flipCoinWithBet(1, betAmount, user);
      const receipt = await client.withdrawFees(owner);
      assert.isTrue(receipt.success);
    });

    it("should not allow non-owner to withdraw fees", async () => {
        const betAmount = 10000;
        await client.flipCoinWithBet(1, betAmount, user);
        const receipt = await client.withdrawFees(user);
        assert.isFalse(receipt.success);
    });

  });

  after(async () => {
    await provider.close();
  });
});
