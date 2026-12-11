import { INVITATION_TIMING as time } from "../constants/invitation-timing";
export const invitationService = {
  remaining(expires: string, now: number) {
    let seconds = Math.max(
      0,
      Math.floor((Date.parse(expires) - now) / time.clockMs),
    );
    const days = Math.floor(
      seconds /
        (time.secondsPerMinute * time.minutesPerHour * time.hoursPerDay),
    );
    seconds %= time.secondsPerMinute * time.minutesPerHour * time.hoursPerDay;
    const hours = Math.floor(
      seconds / (time.secondsPerMinute * time.minutesPerHour),
    );
    seconds %= time.secondsPerMinute * time.minutesPerHour;
    const minutes = Math.floor(seconds / time.secondsPerMinute);
    return `${days} дн. ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds % time.secondsPerMinute).padStart(2, "0")}`;
  },
};
