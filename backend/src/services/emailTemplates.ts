const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const emailLayout = (content: string) => `
  <div style="background:#faf8f5;padding:32px 16px;font-family:Arial,sans-serif;color:#39362f">
    <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #efebe5;border-radius:16px;padding:32px">
      <p style="margin:0 0 24px;color:#746753;font-size:12px;font-weight:bold;letter-spacing:2px">Bodhi System</p>
      ${content}
      <p style="margin:28px 0 0;color:#89847b;font-size:12px;line-height:1.6">If you did not request this, you can safely ignore this email.</p>
    </div>
  </div>
`;

const actionLink = (url: string, label: string) => `
  <p style="margin:24px 0">
    <a href="${escapeHtml(url)}" style="display:inline-block;background:#39362f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${label}</a>
  </p>
  <p style="color:#746753;font-size:13px;line-height:1.6">This link expires in 15 minutes. If the button does not work, copy this link into your browser:<br><span style="word-break:break-all">${escapeHtml(url)}</span></p>
`;

export const verificationEmailHtml = (url: string) =>
  emailLayout(`
    <h1 style="margin:0 0 12px;font-size:24px">Verify your email</h1>
    <p style="margin:0;color:#746753;line-height:1.6">Confirm this email address to activate your Bodhi system employee account.</p>
    ${actionLink(url, "Verify email")}
  `);

export const passwordResetEmailHtml = (url: string) =>
  emailLayout(`
    <h1 style="margin:0 0 12px;font-size:24px">Reset your password</h1>
    <p style="margin:0;color:#746753;line-height:1.6">We received a request to reset the password for your Bodhi system account.</p>
    ${actionLink(url, "Set a new password")}
  `);
