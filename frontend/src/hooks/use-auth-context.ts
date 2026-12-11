import { inject, type UnwrapNestedRefs } from "vue";
import type { useAuth } from "./use-auth";
export function useAuthContext() {
  const auth = inject<UnwrapNestedRefs<ReturnType<typeof useAuth>>>("auth");
  if (!auth) throw new Error("Auth context unavailable");
  return auth;
}
