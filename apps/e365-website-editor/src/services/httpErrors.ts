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
  if (response.status === 404) return `${operation}: blob not found`;
  if (response.status === 403) return `${operation}: access denied or SAS expired`;
  if (response.status === 409) return `${operation}: Azure rejected the request`;
  return `${operation}: Azure returned ${response.status}`;
}
