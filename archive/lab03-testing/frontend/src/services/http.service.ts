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
    let response: Response;
    try {
      response = await fetch(`/api${path}`, {
        signal: AbortSignal.timeout(15_000),
        ...options,
        headers: { "Content-Type": "application/json", ...options.headers },
      });
    } catch {
      throw new HttpError(
        "Не вдалося з’єднатися з сервером. Перевірте, чи запущений Docker.",
        0,
      );
    }
    const data = await response.json();
    if (!response.ok)
      throw new HttpError(
        data.error?.message ?? "Не вдалося виконати запит.",
        response.status,
      );
    return data;
  },
};
