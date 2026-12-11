import { defineComponent, provide, reactive } from "vue";
import WorkspaceHeader from "./WorkspaceHeader.vue";
import WorkspaceView from "./WorkspaceView.vue";
import ProjectsScreen from "../projects/ProjectsScreen.vue";
import ProfileDialog from "../profile/ProfileDialog.vue";
import MembersDialog from "../team/MembersDialog.vue";
import InviteDialog from "../team/InviteDialog.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useAuthContext } from "../../hooks/use-auth-context";
import { useApplication } from "../../hooks/use-application";
export default defineComponent({
  components: {
    WorkspaceHeader,
    WorkspaceView,
    ProjectsScreen,
    ProfileDialog,
    InviteDialog,
    MembersDialog,
    AppIcon,
  },
  setup() {
    const application = reactive(useApplication(useAuthContext()));
    provide("application", application);
    return application;
  },
});
