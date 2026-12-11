import { defineComponent } from "vue";
import RemoveMemberDialog from "./RemoveMemberDialog.vue";
import ModalPanel from "../ui/ModalPanel.vue";
import AppButton from "../ui/AppButton.vue";
import AppInput from "../ui/AppInput.vue";
import UserAvatar from "../ui/UserAvatar.vue";
import ScrollSentinel from "../ui/ScrollSentinel.vue";
import { useApplicationContext } from "../../hooks/use-application-context";
import { FIELD_LIMITS } from "../../constants/field-limits";
export default defineComponent({
  components: {
    RemoveMemberDialog,
    ModalPanel,
    AppButton,
    AppInput,
    UserAvatar,
    ScrollSentinel,
  },
  setup() {
    const application = useApplicationContext();
    return { application, model: application.members, limits: FIELD_LIMITS };
  },
});
