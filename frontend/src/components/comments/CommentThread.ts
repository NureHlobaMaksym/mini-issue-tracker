import { FIELD_LIMITS } from "../../constants/field-limits";
import { defineComponent, toRefs } from "vue";
import CommentItem from "./CommentItem.vue";
import AppInput from "../ui/AppInput.vue";
import AppButton from "../ui/AppButton.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import { useWorkspaceContext } from "../../hooks/use-workspace-context";
export default defineComponent({
  components: { CommentItem, AppInput, AppButton, ScrollSentinel },
  setup() {
    return { ...toRefs(useWorkspaceContext()), limits: FIELD_LIMITS };
  },
});
