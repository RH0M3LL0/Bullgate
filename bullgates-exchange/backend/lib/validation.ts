import { z } from "zod";

export const evmAddress = z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid wallet address");
export const tokenSchema = z.enum(["USDT", "USDC", "ETH"]);

export const quoteInput = z.object({
  token: tokenSchema,
  cryptoAmount: z.number().finite().positive().max(1_000_000), // coins wanted; naira total is worked out on the server
  walletAddress: evmAddress,
});

export const checkoutInput = z.object({
  quoteId: z.string().uuid(),
});

export const estimateInput = z.object({
  token: tokenSchema,
  cryptoAmount: z.number().finite().positive().max(1_000_000),
});
