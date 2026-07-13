import { UAParser } from 'ua-parser-js';
import { Request } from 'express';

export interface ParsedDeviceInfo {
  deviceName: string | null;
  operatingSystem: string | null;
  browser: string | null;
  userAgent: string | null;
  ipAddress: string | null;
}

/**
 * Extracts device/browser/OS/IP info from an incoming request for
 * Session and LoginHistory records.
 */
export function extractDeviceInfo(request: Request): ParsedDeviceInfo {
  const userAgent = request.headers['user-agent'] ?? null;
  const parser = new UAParser(userAgent ?? undefined);
  const result = parser.getResult();

  const deviceParts = [result.device.vendor, result.device.model].filter(
    Boolean,
  );

  const ipAddress =
    (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
    request.socket?.remoteAddress ??
    request.ip ??
    null;

  return {
    deviceName:
      deviceParts.length > 0
        ? deviceParts.join(' ')
        : (result.device.type ?? 'Unknown Device'),
    operatingSystem: result.os.name
      ? `${result.os.name} ${result.os.version ?? ''}`.trim()
      : null,
    browser: result.browser.name
      ? `${result.browser.name} ${result.browser.version ?? ''}`.trim()
      : null,
    userAgent,
    ipAddress,
  };
}
