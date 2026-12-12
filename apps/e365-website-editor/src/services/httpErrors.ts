export class BlobRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "BlobRequestError";
  }
}

export function describeHttpFailure(operation: string, response: Response): string {
  if (response.status === 401) return `${operation}: sign in to continue`;
  if (response.status === 403) return `${operation}: access denied`;
  if (response.status === 404) return `${operation}: not found`;
  if (response.status === 409) return `${operation}: the drafts API rejected the request`;
  return `${operation}: the drafts API returned ${response.status}`;
}
