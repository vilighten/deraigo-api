/**
 * Premium Deraigo email layout
 * Clean white header with logo only + strong footer
 */
export function baseEmailLayout(title: string, bodyHtml: string): string {
  const year = new Date().getFullYear();

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.05);">

            <!-- HEADER (Logo only - Centered) -->
            <tr>
              <td align="center" style="background-color:#ffffff;padding:26px 28px 18px;border-bottom:1px solid #f0f0f0;">
                <img 
                  src="https://res.cloudinary.com/dego5l0i6/image/upload/v1786906356/g2prcpgojgcrgisxbjl4.png" 
                  alt="Deraigo" 
                  width="78" 
                  style="display:block;border:0;margin:0 auto;" 
                />
              </td>
            </tr>

            <!-- BODY -->
            <tr>
              <td style="padding:36px 32px 28px;color:#374151;font-size:15px;line-height:1.65;">
                ${bodyHtml}
              </td>
            </tr>

            <!-- HELP SECTION -->
            <tr>
              <td style="padding:18px 32px;background-color:#fafafa;border-top:1px solid #f0f0f0;">
                <div style="font-size:13px;font-weight:600;color:#111827;margin-bottom:4px;">Need help?</div>
                <div style="font-size:13px;color:#6b7280;line-height:1.5;">
                  Email us at <a href="mailto:support@deraigo.com" style="color:#2563eb;text-decoration:none;font-weight:500;">support@deraigo.com</a>
                </div>
              </td>
            </tr>

            <!-- FOOTER (Improved) -->
            <tr>
              <td align="center" style="padding:26px 32px;background-color:#0a0a0a;color:#9ca3af;font-size:12px;line-height:1.7;">
                
                <div style="font-size:13px;font-weight:700;color:#ffffff;letter-spacing:1.2px;margin-bottom:6px;">DERAIGO</div>
                <div style="color:#9ca3af;margin-bottom:16px;font-size:12px;">Smart Commerce. Trusted Experience.</div>

                <!-- Social Links -->
                <div style="margin-bottom:14px;">
                  <a href="https://instagram.com/deraigo.official" style="color:#9ca3af;text-decoration:none;margin:0 7px;">Instagram</a>
                  <span style="color:#4b5563;">·</span>
                  <a href="https://facebook.com/deraigo" style="color:#9ca3af;text-decoration:none;margin:0 7px;">Facebook</a>
                  <span style="color:#4b5563;">·</span>
                  <a href="https://linkedin.com/company/deraigo" style="color:#9ca3af;text-decoration:none;margin:0 7px;">LinkedIn</a>
                  <span style="color:#4b5563;">·</span>
                  <a href="https://deraigo.com" style="color:#9ca3af;text-decoration:none;margin:0 7px;">Website</a>
                </div>

                <!-- Legal Links -->
                <div style="margin-bottom:12px;">
                  <a href="https://deraigo.com/help" style="color:#9ca3af;text-decoration:none;margin:0 6px;">Help Center</a>
                  <span style="color:#4b5563;">·</span>
                  <a href="https://deraigo.com/privacy" style="color:#9ca3af;text-decoration:none;margin:0 6px;">Privacy</a>
                  <span style="color:#4b5563;">·</span>
                  <a href="https://deraigo.com/terms" style="color:#9ca3af;text-decoration:none;margin:0 6px;">Terms</a>
                </div>

                <div style="color:#6b7280;font-size:11px;">&copy; ${year} Deraigo. All rights reserved.</div>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
