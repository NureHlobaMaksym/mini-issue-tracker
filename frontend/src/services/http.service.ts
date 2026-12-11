import { HTTP_STATUS } from "../constants/http-status";
import { UI_TIMING } from "../constants/ui-timing";
import { APPLICATION_EVENTS } from "../constants/application-events";
export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export const httpService = {
  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.body !== undefined)
      headers.set("Content-Type", "application/json");
    let response: Response;
    try {
      response = await fetch(`/api${path}`, {
        signal: AbortSignal.timeout(UI_TIMING.requestTimeoutMs),
        ...options,
        headers,
      });
    } catch {
      throw new HttpError(
        "Не вдалося з’єднатися. Спробуйте ще раз.",
        HTTP_STATUS.networkError,
      );
    }
    const data = await response.json();
    if (
      response.status === HTTP_STATUS.unauthorized &&
      !path.startsWith("/auth/")
    )
      window.dispatchEvent(new Event(APPLICATION_EVENTS.unauthorized));
    if (!response.ok)
      throw new HttpError(
        data.error?.message ?? "Не вдалося виконати запит.",
        response.status,
      );
    return data;
  },
};
