import { defineComponent } from "vue";
import CommentItem from "./CommentItem.vue";
import AppInput from "../ui/AppInput.vue";
import AppSelect from "../ui/AppSelect.vue";
import AppButton from "../ui/AppButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: {
    CommentItem,
    AppInput,
    AppSelect,
    AppButton,
    AppIcon,
    ScrollSentinel,
  },
  setup: useWorkspaceContext,
});
