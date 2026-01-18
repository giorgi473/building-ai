export interface PasswordResetContentOptions {
  name?: string | null;
  resetUrl: string;
  expiresInMinutes: number;
}

export function getPasswordResetContent(
  options: PasswordResetContentOptions
): { subject: string; html: string; text: string } {
  const { name, resetUrl, expiresInMinutes } = options;

  const greeting = name ? `გამარჯობა, ${name}!` : "გამარჯობა!";

  const subject = "პაროლის აღდგენა — iauristi.online";

  const html = `
<!DOCTYPE html>
<html lang="ka">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f7fa; line-height: 1.6;">
  <!-- Wrapper -->
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f5f7fa;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <!-- Main Container -->
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07); overflow: hidden;">
          
          <!-- Header with Blue Gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 40px 50px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">
                ${greeting}
              </h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 50px 40px 40px 40px;">
              <!-- Message -->
              <p style="margin: 0 0 24px 0; color: #2d3748; font-size: 16px; line-height: 1.7;">
                თქვენ მოითხოვეთ პაროლის აღდგენა თქვენი ანგარიშისთვის iauristi.online-ზე. დააჭირეთ ქვემოთ მოცემულ ღილაკს, რათა შეცვალოთ თქვენი პაროლი.
              </p>
              
              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 32px 0;">
                <tr>
                  <td align="center" style="padding: 0;">
                    <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px; letter-spacing: 0.3px; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4); transition: all 0.3s ease;">
                      პაროლის შეცვლა
                    </a>
                  </td>
                </tr>
              </table>
              
              <!-- Alternative Link -->
              <p style="margin: 32px 0 0 0; color: #718096; font-size: 14px; line-height: 1.6; text-align: center;">
                ან დააკოპირეთ ეს ბმული თქვენს ბრაუზერში:<br>
                <a href="${resetUrl}" style="color: #667eea; text-decoration: none; word-break: break-all;">${resetUrl}</a>
              </p>
            </td>
          </tr>
          
          <!-- Info Box -->
          <tr>
            <td style="padding: 0 40px 40px 40px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #edf2f7; border-radius: 8px; padding: 20px;">
                <tr>
                  <td>
                    <p style="margin: 0 0 8px 0; color: #4a5568; font-size: 14px; font-weight: 600;">
                      ⏱️ ვალიდურობის ვადა
                    </p>
                    <p style="margin: 0 0 16px 0; color: #718096; font-size: 14px; line-height: 1.5;">
                      ეს ბმული ვალიდურია ${expiresInMinutes} წუთის განმავლობაში. თუ ბმული ვადაგასულია, შეგიძლიათ მოითხოვოთ ახალი პაროლის აღდგენის ელფოსტა.
                    </p>
                    <p style="margin: 0; color: #e53e3e; font-size: 14px; line-height: 1.5; font-weight: 600;">
                      ⚠️ უსაფრთხოების შეტყობინება
                    </p>
                    <p style="margin: 8px 0 0 0; color: #718096; font-size: 14px; line-height: 1.5;">
                      თუ თქვენ არ მოითხოვეთ პაროლის აღდგენა, შეგიძლიათ უგულებელყოთ ეს ელფოსტა. თქვენი ანგარიში დარჩება დაცული.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background-color: #f7fafc; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0 0 12px 0; color: #718096; font-size: 13px; line-height: 1.6; text-align: center;">
                ეს ელფოსტა გაიგზავნა თქვენი მოთხოვნის შედეგად. თუ თქვენ არ მოითხოვეთ პაროლის აღდგენა, გთხოვთ დაგვიკავშირდეთ დახმარებისთვის.
              </p>
              <p style="margin: 0; color: #a0aec0; font-size: 12px; text-align: center;">
                © ${new Date().getFullYear()} iauristi.online. ყველა უფლება დაცულია.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `
${greeting}

თქვენ მოითხოვეთ პაროლის აღდგენა თქვენი ანგარიშისთვის iauristi.online-ზე. გადადით შემდეგ ბმულზე, რათა შეცვალოთ თქვენი პაროლი:

${resetUrl}

ვალიდურობის ვადა: ეს ბმული ვალიდურია ${expiresInMinutes} წუთის განმავლობაში.

უსაფრთხოების შეტყობინება:
თუ თქვენ არ მოითხოვეთ პაროლის აღდგენა, შეგიძლიათ უგულებელყოთ ეს ელფოსტა. თქვენი ანგარიში დარჩება დაცული.

© ${new Date().getFullYear()} iauristi.online. ყველა უფლება დაცულია.
  `.trim();

  return { subject, html, text };
}

