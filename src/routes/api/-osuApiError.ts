export class OsuApiError extends Error {
  public status: number;
  public retryAfter: string | null;

  constructor(status: number, retryAfter: string | null) {
    super();
    this.name = "HttpError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}
