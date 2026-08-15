/**
 * Shared premium layout for all Deraigo transactional emails.
 * Apple + Stripe inspired: black & white luxury base with a blue accent.
 * Every template composes its body HTML and passes it in here so that
 * header, footer, help section, and typography stay 100% consistent.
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
  <body style="margin:0;padding:0;background-color:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f7fb;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:20px;overflow:hidden;">

            <!-- HEADER -->
            <tr>
              <td align="center" style="background-color:#0a0a0a;padding:44px 40px;">
                <div style="color:#ffffff;font-size:26px;font-weight:800;letter-spacing:4px;">DERAIGO</div>
                <div style="margin-top:8px;font-size:12px;font-weight:600;letter-spacing:2px;color:#3b82f6;text-transform:uppercase;">Move With Power</div>
              </td>
            </tr>

            <!-- BODY -->
            <tr>
              <td style="padding:44px 40px;color:#374151;font-size:15px;line-height:1.7;">
                ${bodyHtml}
              </td>
            </tr>

            <!-- HELP SECTION -->
            <tr>
              <td style="padding:28px 40px;background-color:#fafafa;border-top:1px solid #eeeeee;">
                <div style="font-size:16px;font-weight:700;color:#111827;margin-bottom:10px;">Need help?</div>
                <div style="font-size:13px;color:#6b7280;line-height:1.7;">
                  Email us at <a href="mailto:support@deraigo.com" style="color:#2563eb;text-decoration:none;font-weight:600;">support@deraigo.com</a><br/>
                  Our team is available for account, security, order and technical questions.
                </div>
              </td>
            </tr>

            <!-- FOOTER -->
            <tr>
              <td align="center" style="padding:32px 40px;background-color:#0a0a0a;color:#9ca3af;font-size:12px;line-height:1.8;">
                <div style="font-size:14px;font-weight:700;color:#ffffff;letter-spacing:1px;margin-bottom:8px;">DERAIGO</div>
                <div>Smart Commerce. Trusted Experience.</div>
                <div style="margin:16px 0;">
                  <a href="https://deraigo.com/help" style="color:#9ca3af;text-decoration:none;margin:0 8px;">Help Center</a>|
                  <a href="https://deraigo.com/privacy" style="color:#9ca3af;text-decoration:none;margin:0 8px;">Privacy</a>|
                  <a href="https://deraigo.com/terms" style="color:#9ca3af;text-decoration:none;margin:0 8px;">Terms</a>
                </div>
                <div>&copy; ${year} Deraigo. All rights reserved.</div>
                <div style="margin-top:12px;color:#6b7280;">This is an automated message &mdash; please do not reply directly to this email.</div>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
