import { defineComponent } from "vue";
import AppSelect from "../ui/AppSelect.vue";
import EditIssueDialog from "./EditIssueDialog.vue";
import DeleteIssueDialog from "./DeleteIssueDialog.vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppIcon from "../ui/AppIcon.vue";
import AppButton from "../ui/AppButton.vue";
import StatusBadge from "../ui/StatusBadge.vue";
import IssueForm from "./IssueForm.vue";
import CommentThread from "../comments/CommentThread.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: {
    ModalPanel,
    EditIssueDialog,
    DeleteIssueDialog,
    AppSelect,
    AppIcon,
    AppButton,
    StatusBadge,
    IssueForm,
    CommentThread,
  },
  setup: useWorkspaceContext,
});
