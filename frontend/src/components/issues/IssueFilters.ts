import { useApplicationContext } from "../../hooks/use-application-context";
import { defineComponent } from "vue";
import AppSelect from "../ui/AppSelect.vue";
import AppButton from "../ui/AppButton.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
import { PRIORITY_OPTIONS } from "../../constants/priority-options";
export default defineComponent({
  components: { AppSelect, AppButton },
  setup() {
    return {
      workspace: useWorkspaceContext(),
      application: useApplicationContext(),
      priorityOptions: [
        { value: "", label: "Усі пріоритети" },
        ...PRIORITY_OPTIONS,
      ],
    };
  },
});
