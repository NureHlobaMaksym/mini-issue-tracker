import { FIELD_LIMITS } from "../../constants/field-limits";
import { defineComponent } from "vue";
import AppInput from "../ui/AppInput.vue";
import AppSelect from "../ui/AppSelect.vue";
import AppButton from "../ui/AppButton.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
import { PRIORITY_OPTIONS } from "../../constants/priority-options";
export default defineComponent({
  components: { AppInput, AppSelect, AppButton },
  setup() {
    return {
      workspace: useWorkspaceContext(),
      priorityOptions: PRIORITY_OPTIONS,
      limits: FIELD_LIMITS,
    };
  },
});
