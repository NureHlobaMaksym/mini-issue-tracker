import { HTTP_STATUS } from "../constants/http-status";
import { APPLICATION_EVENTS } from "../constants/application-events";
import { ref, reactive, computed, onMounted, onBeforeUnmount } from "vue";
import type { Session } from "../interfaces/session.interface";
import { authService } from "../services/auth.service";
import { HttpError } from "../services/http.service";
export function useAuth() {
  const session = ref<Session | null>(null),
    checking = ref(true),
    busy = ref(false),
    error = ref(""),
    mode = ref<"login" | "register">("login");
  const form = reactive({ name: "", email: "", password: "" });
  const token = ref(
      new URLSearchParams(window.location.search).get("invite") ?? "",
    ),
    invitation = ref<{
      project_name: string;
      expires_at: string;
    } | null>(null),
    invitationError = ref("");
  const accountKey = computed(() => session.value?.user.id ?? 0);
  const acceptedProjectId = ref(0);
  function clearInvitation() {
    token.value = "";
    invitation.value = null;
    invitationError.value = "";
    const url = new URL(window.location.href);
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url);
  }
  async function initialize() {
    checking.value = true;
    error.value = "";
    try {
      session.value = await authService.me();
    } catch (e) {
      if (!(e instanceof HttpError) || e.status !== HTTP_STATUS.unauthorized)
        error.value = (e as Error).message;
    } finally {
      checking.value = false;
    }
    if (token.value) {
      try {
        invitation.value = await authService.preview(token.value);
      } catch (e) {
        invitationError.value = (e as Error).message;
      }
    }
  }
  function toggle() {
    mode.value = mode.value === "login" ? "register" : "login";
    error.value = "";
    form.password = "";
  }
  async function submit() {
    if (busy.value) return;
    error.value = authService.validate(form, mode.value === "register");
    if (error.value) return;
    busy.value = true;
    try {
      session.value =
        mode.value === "register"
          ? await authService.register(
              form.name,
              form.email,
              form.password,
              invitation.value ? token.value : undefined,
            )
          : await authService.login(form.email, form.password);
      form.password = "";
      if (mode.value === "register" && invitation.value) clearInvitation();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  async function logout() {
    if (busy.value) return;
    busy.value = true;
    try {
      await authService.logout();
      session.value = null;
      mode.value = "login";
      error.value = "";
      form.password = "";
      form.name = "";
      form.email = "";
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  async function accept() {
    if (busy.value) return;
    busy.value = true;
    try {
      const result = await authService.accept(token.value);
      session.value = result;
      acceptedProjectId.value = result.project_id;
      clearInvitation();
    } catch (e) {
      invitationError.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  const expired = () => {
    session.value = null;
    error.value = "Сеанс завершився. Увійдіть знову.";
  };
  onMounted(() => {
    void initialize();
    window.addEventListener(APPLICATION_EVENTS.unauthorized, expired);
  });
  onBeforeUnmount(() =>
    window.removeEventListener(APPLICATION_EVENTS.unauthorized, expired),
  );
  return {
    session,
    checking,
    busy,
    error,
    mode,
    form,
    token,
    invitation,
    invitationError,
    accountKey,
    acceptedProjectId,
    toggle,
    submit,
    logout,
    accept,
    clearInvitation,
    initialize,
  };
}
