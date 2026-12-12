import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const editorDocuments = sqliteTable('editor_documents', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
export const editorShares = sqliteTable('editor_shares', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  revokeHash: text('revoke_hash').notNull(),
  createdAt: integer('created_at').notNull(),
});
