import { defineComponent } from "vue";
import IssueRow from "./IssueRow.vue";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { IssueRow, AppButton, AppIcon, ScrollSentinel },
  setup: useWorkspaceContext,
});
