import { defineComponent } from "vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppInput from "../ui/AppInput.vue";
import AppButton from "../ui/AppButton.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { ModalPanel, AppInput, AppButton },
  setup: useWorkspaceContext,
});
