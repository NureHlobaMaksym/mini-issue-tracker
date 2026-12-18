import { defineComponent, computed, type PropType } from "vue";
import type { Comment } from "../../interfaces/comment.interface";
import type { User } from "../../interfaces/user.interface";
import UserAvatar from "../ui/UserAvatar.vue";
import { formatService } from "../../services/format.service";
export default defineComponent({
  components: { UserAvatar },
  props: {
    comment: { type: Object as PropType<Comment>, required: true },
    users: { type: Array as PropType<User[]>, required: true },
  },
  setup(props) {
    return {
      name: computed(
        () =>
          props.users.find((u) => u.id === props.comment.author_id)?.name ??
          "Користувач",
      ),
      date: computed(() => formatService.dateTime(props.comment.created_at)),
    };
  },
});
