import { defineComponent, provide, reactive } from "vue";
import AuthForm from "./components/auth/AuthForm.vue";
import InvitationPrompt from "./components/auth/InvitationPrompt.vue";
import ApplicationView from "./components/layout/ApplicationView.vue";
import AppIcon from "./components/ui/AppIcon.vue";
import { useAuth } from "./hooks/use-auth";
export default defineComponent({
  components: { AuthForm, InvitationPrompt, ApplicationView, AppIcon },
  setup() {
    const auth = reactive(useAuth());
    provide("auth", auth);
    return auth;
  },
});
