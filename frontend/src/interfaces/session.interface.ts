import type { User } from "./user.interface";
export interface Session {
  user: User & {
    email: string;
  };
}
