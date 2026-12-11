import { defineComponent, type PropType } from "vue";
import type { Project } from "../../interfaces/project.interface";
import ProjectRow from "./ProjectRow.vue";
export default defineComponent({
  components: { ProjectRow },
  props: {
    items: { type: Array as PropType<Project[]>, required: true },
    userId: { type: Number, required: true },
  },
  emits: ["open", "edit", "remove"],
});
