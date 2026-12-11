import { ref, computed, onBeforeUnmount, watch, type Ref } from "vue";
import type { Project } from "../interfaces/project.interface";
import { authService } from "../services/auth.service";
import { invitationService } from "../services/invitation.service";
import { INVITATION_TIMING } from "../constants/invitation-timing";
export function useInvitation(project: Ref<Project | null>) {
  const opened = ref(false),
    busy = ref(false),
    error = ref(""),
    link = ref(""),
    copied = ref(false),
    expires = ref(""),
    now = ref(Date.now()),
    invalid = ref(false);
  let fingerprint = "",
    version = 0;
  const valid = computed(
    () =>
      !invalid.value && !!link.value && Date.parse(expires.value) > now.value,
  );
  const remaining = computed(() =>
    invitationService.remaining(expires.value, now.value),
  );
  function close() {
    opened.value = false;
    version++;
    busy.value = false;
  }
  async function generate() {
    if (busy.value || !project.value) return;
    const current = ++version;
    busy.value = true;
    error.value = "";
    try {
      const result = await authService.invite(project.value.id);
      if (current !== version) return;
      const url = new URL("/", window.location.origin);
      url.searchParams.set("invite", result.token);
      link.value = url.href;
      expires.value = result.expires_at;
      fingerprint = result.fingerprint;
      invalid.value = false;
      copied.value = false;
      now.value = Date.now();
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      if (current === version) busy.value = false;
    }
  }
  async function open() {
    if (!project.value) return;
    opened.value = true;
    link.value = "";
    error.value = "";
    copied.value = false;
    invalid.value = false;
    const current = ++version;
    busy.value = true;
    try {
      const result = await authService.invitationStatus(project.value.id);
      if (current !== version) return;
      if (result.active && result.token && result.expires_at) {
        const url = new URL("/", window.location.origin);
        url.searchParams.set("invite", result.token);
        link.value = url.href;
        expires.value = result.expires_at;
        fingerprint = result.fingerprint ?? "";
        now.value = Date.now();
      } else invalid.value = result.reason !== "missing";
    } catch (e) {
      if (current === version) error.value = (e as Error).message;
    } finally {
      if (current === version) busy.value = false;
    }
  }
  async function copy() {
    if (!valid.value) return;
    try {
      await navigator.clipboard.writeText(link.value);
      copied.value = true;
    } catch {
      error.value = "Скопіюйте посилання з поля вручну.";
    }
  }
  const clock = setInterval(() => {
    if (opened.value) now.value = Date.now();
  }, INVITATION_TIMING.clockMs);
  const poll = setInterval(async () => {
    if (!opened.value || !project.value || !valid.value) return;
    const current = version;
    try {
      const status = await authService.invitationStatus(project.value.id);
      if (current === version)
        invalid.value = !status.active || status.fingerprint !== fingerprint;
    } catch {
      return;
    }
  }, INVITATION_TIMING.pollMs);
  watch(() => project.value?.id, close);
  onBeforeUnmount(() => {
    version++;
    clearInterval(clock);
    clearInterval(poll);
  });
  return {
    opened,
    busy,
    error,
    link,
    copied,
    valid,
    invalid,
    remaining,
    open,
    close,
    generate,
    copy,
  };
}
