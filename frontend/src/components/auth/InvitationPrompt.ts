import { defineComponent } from "vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppButton from "../ui/AppButton.vue";
import { useAuthContext } from "../../hooks/use-auth-context";
export default defineComponent({
  components: { ModalPanel, AppButton },
  setup: useAuthContext,
});
