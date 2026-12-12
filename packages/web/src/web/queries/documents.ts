import { useMutation } from "@tanstack/react-query";
import { orpc } from "../lib/api";
export function useSaveDocument() {
  return useMutation(orpc.documents.save.mutationOptions());
}
