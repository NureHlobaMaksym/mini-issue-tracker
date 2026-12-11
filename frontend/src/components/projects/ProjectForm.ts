import { defineComponent, type PropType, type UnwrapNestedRefs } from "vue";
import AppInput from "../ui/AppInput.vue";
import AppButton from "../ui/AppButton.vue";
import ModalPanel from "../ui/ModalPanel.vue";
import type { useProjects } from "../../hooks/use-projects";
import { FIELD_LIMITS } from "../../constants/field-limits";
export default defineComponent({
  components: { AppInput, AppButton, ModalPanel },
  props: {
    model: {
      type: Object as PropType<
        UnwrapNestedRefs<ReturnType<typeof useProjects>>
      >,
      required: true,
    },
  },
  setup() {
    return { limits: FIELD_LIMITS };
  },
});
