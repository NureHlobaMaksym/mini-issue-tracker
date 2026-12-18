import { defineComponent, provide, reactive } from "vue";
import WorkspaceSidebar from "./components/layout/WorkspaceSidebar.vue";
import WorkspaceHeader from "./components/layout/WorkspaceHeader.vue";
import IssueStatistics from "./components/issues/IssueStatistics.vue";
import IssueFilters from "./components/issues/IssueFilters.vue";
import IssueTable from "./components/issues/IssueTable.vue";
import IssueDetail from "./components/issues/IssueDetail.vue";
import AppButton from "./components/ui/AppButton.vue";
import AppIcon from "./components/ui/AppIcon.vue";
import { useWorkspace } from "./hooks/use-workspace";
export default defineComponent({
  components: {
    WorkspaceSidebar,
    WorkspaceHeader,
    IssueStatistics,
    IssueFilters,
    IssueTable,
    IssueDetail,
    AppButton,
    AppIcon,
  },
  setup() {
    const workspace = reactive(useWorkspace());
    provide("workspace", workspace);
    return workspace;
  },
});
