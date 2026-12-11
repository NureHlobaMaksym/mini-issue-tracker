import { computed, defineComponent, type PropType } from "vue";
import type { Project } from "../../interfaces/project.interface";
import AppButton from "../ui/AppButton.vue";
import { formatService } from "../../services/format.service";
export default defineComponent({
  components: { AppButton },
  props: {
    project: { type: Object as PropType<Project>, required: true },
    userId: { type: Number, required: true },
  },
  emits: ["open", "edit", "remove"],
  setup(props, { emit }) {
    const open = () => emit("open", props.project);
    const keyboard = (event: KeyboardEvent) => {
      if (event.target === event.currentTarget) open();
    };
    return {
      open,
      keyboard,
      edit: () => emit("edit", props.project),
      remove: () => emit("remove", props.project),
      isOwner: computed(() => props.project.owner_id === props.userId),
      date: computed(() => formatService.date(props.project.created_at)),
    };
  },
});
