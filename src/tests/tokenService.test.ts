// src/tests/tokenService.test.ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAgoraToken } from '../services/tokenService';

describe('tokenService.fetchAgoraToken', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends POST /api/token with Bearer token and returns parsed payload', async () => {
    const payload = {
      token: '007testtoken',
      appId: '00000000000000000000000000000001',
      uid: 'user-1',
      expiresIn: 3600,
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    });
    vi.stubGlobal('fetch', fetchMock);

    const controller = new AbortController();
    const result = await fetchAgoraToken('chat_123', 'id-token-abc', controller.signal);

    expect(result).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/token',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer id-token-abc',
        },
        body: JSON.stringify({ channelName: 'chat_123' }),
        signal: controller.signal,
      })
    );
  });

  it('surfaces backend JSON error message on non-OK response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Not authorized for this chat channel' }),
      })
    );

    await expect(fetchAgoraToken('chat_123', 'id-token')).rejects.toThrow(
      'Not authorized for this chat channel'
    );
  });
});
