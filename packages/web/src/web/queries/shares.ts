import { useQuery, useMutation } from "@tanstack/react-query";
import { orpc } from "../lib/api";
export function useSharedDocument(id: string) {
  return useQuery(orpc.shares.get.queryOptions({ input: { id }, retry: false }));
}
export function useCreateShare() {
  return useMutation(orpc.shares.create.mutationOptions());
}
export function useRevokeShare() {
  return useMutation(orpc.shares.revoke.mutationOptions());
}
