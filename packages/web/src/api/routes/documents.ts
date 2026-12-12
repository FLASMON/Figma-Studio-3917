import { z } from "zod";
import { eq } from "drizzle-orm";
import { base } from "../__core/app";
import { db } from "../database";
import { editorDocuments } from "../database/schema";
export const documents = {
  get: base.input(z.object({ id: z.string() })).handler(async ({ input }) => {
    const rows = await db.select().from(editorDocuments).where(eq(editorDocuments.id, input.id));
    return rows[0] ?? null;
  }),
  save: base
    .input(z.object({ id: z.string(), data: z.string().max(20000000) }))
    .handler(async ({ input }) => {
      const updatedAt = Date.now();
      await db
        .insert(editorDocuments)
        .values({ ...input, updatedAt })
        .onConflictDoUpdate({ target: editorDocuments.id, set: { data: input.data, updatedAt } });
      return { updatedAt };
    }),
};
