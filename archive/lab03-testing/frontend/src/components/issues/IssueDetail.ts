import { defineComponent } from "vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppIcon from "../ui/AppIcon.vue";
import AppButton from "../ui/AppButton.vue";
import AppSelect from "../ui/AppSelect.vue";
import StatusBadge from "../ui/StatusBadge.vue";
import PriorityBadge from "../ui/PriorityBadge.vue";
import UserAvatar from "../ui/UserAvatar.vue";
import IssueForm from "./IssueForm.vue";
import CommentThread from "../comments/CommentThread.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: {
    ModalPanel,
    AppIcon,
    AppButton,
    AppSelect,
    StatusBadge,
    PriorityBadge,
    UserAvatar,
    IssueForm,
    CommentThread,
  },
  setup: useWorkspaceContext,
});
