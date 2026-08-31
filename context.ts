import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { parse } from "cookie";
import { sdk } from "./sdk";
import { STORE_OWNER_COOKIE, verifyOwnerSession } from "../ownerAccess";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  isStoreOwner: boolean;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  let isStoreOwner = false;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  try {
    const cookies = parse(opts.req.headers.cookie ?? "");
    isStoreOwner = await verifyOwnerSession(cookies[STORE_OWNER_COOKIE]);
  } catch {
    isStoreOwner = false;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    isStoreOwner,
  };
}
