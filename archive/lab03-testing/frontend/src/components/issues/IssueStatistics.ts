import { defineComponent } from "vue";
import AppIcon from "../ui/AppIcon.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { AppIcon },
  setup: useWorkspaceContext,
});
