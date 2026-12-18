import { ref, watch } from "vue";
import { useAuthContext } from "./use-auth-context";
import { useApplicationContext } from "./use-application-context";
import { authService } from "../services/auth.service";
import { FIELD_LIMITS } from "../constants/field-limits";
export function useProfile() {
  const auth = useAuthContext(),
    application = useApplicationContext(),
    name = ref(""),
    saving = ref(false),
    error = ref("");
  watch(
    () => application.profileOpened,
    (opened) => {
      if (opened) {
        name.value = auth.session?.user.name ?? "";
        error.value = "";
      }
    },
  );
  async function save() {
    if (saving.value) return;
    if (!name.value.trim()) {
      error.value = "Вкажіть ім’я.";
      return;
    }
    if ([...name.value.trim()].length > FIELD_LIMITS.name.max) {
      error.value = `Ім’я має містити не більше ${FIELD_LIMITS.name.max} символів.`;
      return;
    }
    saving.value = true;
    error.value = "";
    try {
      auth.session = await authService.updateProfile(name.value);
      application.closeProfile();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      saving.value = false;
    }
  }
  return { auth, application, name, saving, error, save, limits: FIELD_LIMITS };
}
