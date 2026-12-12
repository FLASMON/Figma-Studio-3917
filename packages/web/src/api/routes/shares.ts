import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { db } from "../database";
import { editorShares } from "../database/schema";
import { createHash, randomBytes } from "node:crypto";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const token = z.string().regex(/^[a-f0-9]{48}$/);
export const shares = {
  create: base.input(z.object({ data: z.string().max(20000000) })).handler(async ({ input }) => {
    const id = randomBytes(24).toString("hex"),
      revokeToken = randomBytes(24).toString("hex");
    const d = JSON.parse(input.data);
    if (!Array.isArray(d.pages)) throw new ORPCError("BAD_REQUEST");
    await db
      .insert(editorShares)
      .values({ id, data: input.data, revokeHash: hash(revokeToken), createdAt: Date.now() });
    return { id, revokeToken };
  }),
  get: base.input(z.object({ id: token })).handler(async ({ input }) => {
    const [r] = await db
      .select({ data: editorShares.data, createdAt: editorShares.createdAt })
      .from(editorShares)
      .where(eq(editorShares.id, input.id));
    if (!r) throw new ORPCError("NOT_FOUND", { message: "Ce lien est invalide ou a été révoqué." });
    return r;
  }),
  revoke: base.input(z.object({ id: token, revokeToken: token })).handler(async ({ input }) => {
    const deleted = await db
      .delete(editorShares)
      .where(
        and(eq(editorShares.id, input.id), eq(editorShares.revokeHash, hash(input.revokeToken))),
      )
      .returning({ id: editorShares.id });
    if (!deleted.length) throw new ORPCError("NOT_FOUND");
    return { revoked: true };
  }),
};
