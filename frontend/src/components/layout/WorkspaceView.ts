import { defineComponent, provide, reactive, type PropType } from "vue";
import type { Project } from "../../interfaces/project.interface";
import IssueFilters from "../issues/IssueFilters.vue";
import IssueBoard from "../board/IssueBoard.vue";
import CloseIssueDialog from "../issues/CloseIssueDialog.vue";
import IssueDetail from "../issues/IssueDetail.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useWorkspace } from "../../hooks/use-workspace";
import { useAuthContext } from "../../hooks/use-auth-context";
export default defineComponent({
  components: {
    IssueFilters,
    IssueBoard,
    IssueDetail,
    CloseIssueDialog,
    AppIcon,
  },
  props: { project: { type: Object as PropType<Project>, required: true } },
  setup(props) {
    const auth = useAuthContext();
    const workspace = reactive(
      useWorkspace(auth.session!.user.id, props.project),
    );
    provide("workspace", workspace);
    return { workspace };
  },
});
