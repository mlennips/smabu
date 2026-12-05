import { handlePopupCallback, isPopupCallback } from './popup-callback';

describe('MSAL popup callback', () => {
  it('detects an authorization response in a child window', () => {
    expect(isPopupCallback({ hash: '#code=abc&state=xyz', search: '' }, true)).toBe(true);
    expect(isPopupCallback({ hash: '', search: '?error=access_denied&state=xyz' }, true)).toBe(true);
  });

  it('does not intercept normal navigation or a top-level response', () => {
    expect(isPopupCallback({ hash: '#section', search: '' }, true)).toBe(false);
    expect(isPopupCallback({ hash: '#code=abc', search: '' }, true)).toBe(false);
    expect(isPopupCallback({ hash: '#code=abc&state=xyz', search: '' }, false)).toBe(false);
  });

  it('hands the response to the MSAL 5 bridge and removes it from the popup URL', async () => {
    const messages: { channel: string; data: unknown }[] = [];
    const closeChannel = vi.fn();
    class TestBroadcastChannel {
      constructor(private readonly name: string) {}
      postMessage(data: unknown): void { messages.push({ channel: this.name, data }); }
      close(): void { closeChannel(); }
    }
    const state = btoa(JSON.stringify({ id: 'test-request-id', meta: { interactionType: 'popup' } }));
    const hash = `#code=example-code&state=${encodeURIComponent(state)}`;
    const close = vi.spyOn(window, 'close').mockImplementation(vi.fn());
    vi.stubGlobal('BroadcastChannel', TestBroadcastChannel);
    window.history.replaceState(null, '', `/${hash}`);

    try {
      await handlePopupCallback();
      expect(messages).toEqual([{ channel: 'test-request-id', data: { v: 1, payload: hash.slice(1) } }]);
      expect(window.location.hash).toBe('');
      expect(close).toHaveBeenCalledOnce();
    } finally {
      close.mockRestore();
      vi.unstubAllGlobals();
      window.history.replaceState(null, '', '/');
    }
  });
});
