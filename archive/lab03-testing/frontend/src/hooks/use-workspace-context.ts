import { inject, type UnwrapNestedRefs } from "vue";
import type { useWorkspace } from "./use-workspace";
export function useWorkspaceContext() {
  const workspace =
    inject<UnwrapNestedRefs<ReturnType<typeof useWorkspace>>>("workspace");
  if (!workspace) throw new Error("Workspace is unavailable");
  return workspace;
}
