export function isPopupCallback(location: Pick<Location, 'hash' | 'search'>, isChildWindow: boolean): boolean {
  if (!isChildWindow) {
    return false;
  }

  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(location.search);
  return [hash, query].some((params) => params.has('state') && (params.has('code') || params.has('error')));
}

export async function handlePopupCallback(): Promise<void> {
  const { broadcastResponseToMainFrame } = await import('@azure/msal-browser/redirect-bridge');
  await broadcastResponseToMainFrame();
}
