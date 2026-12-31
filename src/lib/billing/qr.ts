import QRCode from 'qrcode';

/**
 * Renders a QR payload as an inline SVG data URL so the checkout page
 * never depends on a third-party QR generator for wallet instructions.
 */
export async function buildQrSvgDataUrl(payload: string): Promise<string> {
  const svg = await QRCode.toString(payload, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 260,
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
