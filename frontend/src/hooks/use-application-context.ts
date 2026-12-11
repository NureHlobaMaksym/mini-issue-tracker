import { inject, type UnwrapNestedRefs } from "vue";
import type { useApplication } from "./use-application";
export function useApplicationContext() {
  const application =
    inject<UnwrapNestedRefs<ReturnType<typeof useApplication>>>("application");
  if (!application) throw new Error("Application context unavailable");
  return application;
}
