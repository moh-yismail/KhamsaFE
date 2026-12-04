export function visitPathFromQr(value: string, origin: string): string {
  const url = new URL(value.trim(), origin);
  const match = /^\/visit\/([a-zA-Z0-9_-]+)\/?$/.exec(url.pathname);
  const qrToken = url.searchParams.get('qr');
  if (
    url.origin !== origin ||
    url.username ||
    url.password ||
    url.hash ||
    !match ||
    !qrToken ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(qrToken) ||
    url.searchParams.getAll('qr').length !== 1
  ) {
    throw new Error('Scan a current provider loyalty QR from this website.');
  }
  return `/visit/${match[1]}?qr=${encodeURIComponent(qrToken)}`;
}
