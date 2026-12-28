import { type Chain, type PublicClient, type WalletClient, createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import type { KeyedAccount } from "../genesis/accounts.ts";
import type { NetworkNode } from "../network/network.ts";

export function devnetChain(chainId: number, rpcUrl: string): Chain {
  return defineChain({
    id: chainId,
    name: "viction-devnet",
    nativeCurrency: { name: "Viction", symbol: "VIC", decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
  });
}

/**
 * geth 1.9.25 receipts have no effectiveGasPrice (added in 1.10 with London). Before London geth 1.10 reports the
 * transaction's own gasPrice there, so fill that in from eth_getTransactionByHash.
 */
const fetchFn = async (input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> => {
  const res = await fetch(input, init);
  const req = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
  if (req?.method !== "eth_getTransactionReceipt") return res;
  const body = (await res.json()) as { result?: { effectiveGasPrice?: string } | null };
  if (body.result && body.result.effectiveGasPrice === undefined) {
    const tx = await fetch(input, { ...init, body: JSON.stringify({ ...req, method: "eth_getTransactionByHash" }) }).then((r) => r.json() as Promise<{ result?: { gasPrice?: string } }>);
    body.result.effectiveGasPrice = tx.result?.gasPrice;
  }
  return new Response(JSON.stringify(body), { status: res.status, headers: { "content-type": "application/json" } });
};

export function publicClientFor(node: NetworkNode, chainId: number): PublicClient {
  return createPublicClient({ chain: devnetChain(chainId, node.rpcUrl), transport: http(node.rpcUrl, { fetchFn }) });
}

export function walletClientFor(node: NetworkNode, chainId: number, account: KeyedAccount): WalletClient {
  return createWalletClient({
    account: privateKeyToAccount(account.privateKey),
    chain: devnetChain(chainId, node.rpcUrl),
    transport: http(node.rpcUrl, { fetchFn }),
  });
}
