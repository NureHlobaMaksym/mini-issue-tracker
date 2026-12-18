import { defineComponent } from "vue";
import AppInput from "../ui/AppInput.vue";
import AppSelect from "../ui/AppSelect.vue";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
import { STATUS_OPTIONS } from "../../constants/status-options";
import { PRIORITY_OPTIONS } from "../../constants/priority-options";
export default defineComponent({
  components: { AppInput, AppSelect, AppButton, AppIcon },
  setup() {
    return {
      workspace: useWorkspaceContext(),
      statusOptions: [{ value: "", label: "Усі статуси" }, ...STATUS_OPTIONS],
      priorityOptions: [
        { value: "", label: "Усі пріоритети" },
        ...PRIORITY_OPTIONS,
      ],
    };
  },
});
