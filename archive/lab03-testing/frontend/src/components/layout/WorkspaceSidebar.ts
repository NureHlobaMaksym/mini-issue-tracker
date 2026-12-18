import { defineComponent } from "vue";
import AppIcon from "../ui/AppIcon.vue";
import AppButton from "../ui/AppButton.vue";
import UserAvatar from "../ui/UserAvatar.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { AppIcon, AppButton, UserAvatar },
  setup() {
    const workspace = useWorkspaceContext();
    return {
      workspace,
      reset: () => {
        workspace.filters.status = "";
        workspace.filters.priority = "";
        workspace.filters.search = "";
      },
    };
  },
});
