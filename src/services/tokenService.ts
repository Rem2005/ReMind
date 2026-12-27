// src/services/tokenService.ts
import { env } from '../config/env';
import type { AgoraTokenResponse } from '../types/domain';

export async function fetchAgoraToken(
  channelName: string,
  idToken: string,
  signal?: AbortSignal
): Promise<AgoraTokenResponse> {
  const response = await fetch(`${env.tokenServerUrl}/api/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ channelName }),
    signal,
  });

  if (!response.ok) {
    let message = 'Could not connect to call server. Please try again.';
    try {
      const payload = (await response.json()) as { error?: string };
      if (typeof payload.error === 'string' && payload.error.trim()) {
        message = payload.error;
      }
    } catch {
      // Preserve fallback message if error body is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as AgoraTokenResponse;
}
