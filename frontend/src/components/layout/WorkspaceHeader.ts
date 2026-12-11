import { defineComponent } from "vue";
import AppButton from "../ui/AppButton.vue";
import { useAuthContext } from "../../hooks/use-auth-context";
import { useApplicationContext } from "../../hooks/use-application-context";
export default defineComponent({
  components: { AppButton },
  setup() {
    return { auth: useAuthContext(), application: useApplicationContext() };
  },
});
