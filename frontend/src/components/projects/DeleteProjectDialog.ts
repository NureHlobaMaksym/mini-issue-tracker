import { defineComponent, type PropType, type UnwrapNestedRefs } from "vue";
import AppButton from "../ui/AppButton.vue";
import ModalPanel from "../ui/ModalPanel.vue";
import type { useProjects } from "../../hooks/use-projects";
export default defineComponent({
  components: { AppButton, ModalPanel },
  props: {
    model: {
      type: Object as PropType<
        UnwrapNestedRefs<ReturnType<typeof useProjects>>
      >,
      required: true,
    },
  },
});
