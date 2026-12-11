import { defineComponent } from "vue";
import BoardColumn from "./BoardColumn.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { BoardColumn },
  setup: useWorkspaceContext,
});
