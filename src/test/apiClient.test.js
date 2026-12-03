import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  apiRequest,
  clearSession,
  refreshAuthSession,
} from '../services/apiClient';

const jsonResponse = (body) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  clearSession();
  sessionStorage.clear();
});

describe('API request coordination', () => {
  it('deduplicates concurrent GET requests for the same path', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse({ items: [] })));
    vi.stubGlobal('fetch', fetchMock);

    const [first, second] = await Promise.all([
      apiRequest('/resources'),
      apiRequest('/resources'),
    ]);

    expect(first).toEqual({ items: [] });
    expect(second).toEqual({ items: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('deduplicates identical in-flight mutations', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse({ saved: true })));
    vi.stubGlobal('fetch', fetchMock);
    const options = { method: 'POST', body: { slug: 'resource-1' }, auth: false };

    const [first, second] = await Promise.all([
      apiRequest('/resources/resource-1/bookmark', options),
      apiRequest('/resources/resource-1/bookmark', options),
    ]);

    expect(first).toEqual({ saved: true });
    expect(second).toEqual({ saved: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shares a refresh request between concurrent session restores', async () => {
    sessionStorage.setItem('lq_refresh_token', 'expired-access-refresh-token');
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        jsonResponse({
          tokens: {
            access_token: 'fresh-access-token',
            refresh_token: 'fresh-refresh-token',
          },
          user: { email: 'learner@example.com' },
          progress: { xp: 0 },
        })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const [first, second] = await Promise.all([
      refreshAuthSession(),
      refreshAuthSession(),
    ]);

    expect(first).toEqual(second);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('lq_refresh_token')).toBe('fresh-refresh-token');
  });
});
