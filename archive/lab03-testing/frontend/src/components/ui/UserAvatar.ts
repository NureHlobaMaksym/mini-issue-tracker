import { defineComponent, computed } from "vue";
import { formatService } from "../../services/format.service";
export default defineComponent({
  props: { name: { type: String, default: "" } },
  setup(props) {
    return { initials: computed(() => formatService.initials(props.name)) };
  },
});
