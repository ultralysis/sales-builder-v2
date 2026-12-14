/** Why a tabappv2 request failed, in the terms the UI reacts to. */
export type ApiError =
  | { kind: 'unauthenticated' }
  | { kind: 'projectNotFound'; message: string }
  | { kind: 'configInvalid'; message: string; setting?: string }
  | { kind: 'validation'; message: string; param?: string }
  | { kind: 'server'; message?: string }
  | { kind: 'network' };

/** Thrown by TabappV2Client; resources expose it as their error. */
export class ApiFailure extends Error {
  constructor(readonly error: ApiError) {
    super(`tabappv2 request failed: ${error.kind}`);
    this.name = 'ApiFailure';
  }
}

export function apiErrorOf(error: unknown): ApiError {
  return error instanceof ApiFailure ? error.error : { kind: 'server' };
}
