import type {
  Connection,
  Finality,
  GetVersionedTransactionConfig,
} from "@solana/web3.js";

import { getLogger } from "@coral-xyz/common";

const logger = getLogger("confirm-transaction");

export async function confirmTransaction(
  c: Connection,
  txSig: string,
  commitmentOrConfig?: GetVersionedTransactionConfig | Finality
): Promise<ReturnType<(typeof c)["getParsedTransaction"]>> {
  return new Promise(async (resolve, reject) => {
    logger.debug("starting confirmation with timeout", { txSig });
    setTimeout(
      () =>
        reject(new Error(`30 second timeout: unable to confirm transaction`)),
      30000
    );
    await new Promise((resolve) => setTimeout(resolve, 5000));
    logger.debug("initial 5s delay complete, starting polling", { txSig });

    const config = {
      // Support confirming Versioned Transactions
      maxSupportedTransactionVersion: 0,
      ...(typeof commitmentOrConfig === "string"
        ? {
            commitment: commitmentOrConfig,
          }
        : commitmentOrConfig),
    };

    let attempts = 0;
    let tx = await c.getParsedTransaction(txSig, config);
    logger.debug("first getParsedTransaction attempt", { txSig, found: tx !== null });
    while (tx === null) {
      attempts++;
      logger.debug(`polling attempt ${attempts}`, { txSig });
      tx = await c.getParsedTransaction(txSig, config);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (attempts > 25) { // Prevent infinite loop, though timeout should catch it
        logger.warn("exceeded max polling attempts", { txSig, attempts });
        break;
      }
    }
    logger.debug("confirmation complete", { txSig, found: tx !== null, attempts });
    resolve(tx);
  });
}
