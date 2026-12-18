export const formatService = {
  date: (value: string) =>
    new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short" }).format(
      new Date(value),
    ),
  dateTime: (value: string) =>
    new Intl.DateTimeFormat("uk-UA", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value)),
  initials: (name?: string) =>
    name
      ? name
          .split(" ")
          .map((s) => s[0])
          .join("")
      : "—",
};
