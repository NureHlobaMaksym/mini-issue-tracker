import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  type UnwrapNestedRefs,
} from "vue";
import type { useAuth } from "./use-auth";
import type { Project } from "../interfaces/project.interface";
import { projectService } from "../services/project.service";
import { useMembers } from "./use-members";
import { useInvitation } from "./use-invitation";
export function useApplication(
  auth: UnwrapNestedRefs<ReturnType<typeof useAuth>>,
) {
  const project = ref<Project | null>(null),
    opening = ref(false),
    error = ref(""),
    profileOpened = ref(false);
  const invite = useInvitation(project),
    members = useMembers(project);
  let version = 0;
  const canInvite = computed(
    () => project.value?.owner_id === auth.session?.user.id,
  );
  const projectId = computed(() => project.value?.id ?? 0);
  function updateUrl(id?: number) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("project", String(id));
    else url.searchParams.delete("project");
    window.history.pushState({}, "", url);
  }
  async function open(item: Pick<Project, "id">, updateHistory = true) {
    const current = ++version;
    opening.value = true;
    error.value = "";
    try {
      const fresh = await projectService.get(item.id);
      if (current === version) {
        project.value = fresh;
        if (updateHistory) updateUrl(fresh.id);
      }
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      if (current === version) opening.value = false;
    }
  }
  function back() {
    version++;
    project.value = null;
    error.value = "";
    opening.value = false;
    updateUrl();
  }
  async function restore() {
    const id = Number(
      new URLSearchParams(window.location.search).get("project"),
    );
    if (!Number.isSafeInteger(id) || id <= 0) {
      version++;
      project.value = null;
      opening.value = false;
      return;
    }
    await open({ id }, false);
  }
  const showProfile = () => (profileOpened.value = true);
  const closeProfile = () => (profileOpened.value = false);
  watch(
    () => auth.session?.user.id,
    (userId) => {
      version++;
      project.value = null;
      error.value = "";
      if (userId) void restore();
    },
    { immediate: true },
  );
  watch(
    () => auth.acceptedProjectId,
    (id) => {
      if (id) void open({ id });
    },
  );
  onMounted(() => window.addEventListener("popstate", restore));
  onBeforeUnmount(() => {
    version++;
    window.removeEventListener("popstate", restore);
  });
  return {
    project,
    projectId,
    opening,
    error,
    profileOpened,
    canInvite,
    invite,
    members,
    open,
    back,
    showProfile,
    closeProfile,
  };
}
