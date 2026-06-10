import nodemailer from 'nodemailer';

/**
 * 이메일 발송 계층.
 * EMAIL_USER / EMAIL_PASSWORD 가 설정되어 있으면 실제 메일을 발송하고,
 * 없으면 dev 폴백으로 서버 콘솔에 인증코드를 출력한다(로컬 테스트용).
 */

const {
  EMAIL_USER,
  EMAIL_PASSWORD,
  EMAIL_FROM,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
  SMTP_SECURE,
} = process.env;

const mailUser = EMAIL_USER || SMTP_USER;
const mailPass = EMAIL_PASSWORD || SMTP_PASS;
const mailFrom = EMAIL_FROM || SMTP_FROM || mailUser;

export const isSmtpConfigured = Boolean(mailUser && mailPass);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      service: EMAIL_USER ? 'gmail' : undefined,
      host: EMAIL_USER ? undefined : SMTP_HOST,
      port: EMAIL_USER ? 465 : Number(SMTP_PORT) || 587,
      secure: EMAIL_USER ? true : SMTP_SECURE === 'true' || Number(SMTP_PORT) === 465,
      auth: { user: mailUser, pass: mailPass },
      tls: {
        rejectUnauthorized: false,
      },
      connectionTimeout: 10000,
      greetingTimeout: 5000,
    })
  : null;

function codeEmailHtml(code: string): string {
  return `
  <div style="font-family:Pretendard,Apple SD Gothic Neo,sans-serif;max-width:480px;margin:0 auto;padding:32px;border:1px solid #ECECEC;border-radius:16px">
    <div style="font-size:24px;font-weight:800;color:#FFC83B">✚ DOMO</div>
    <h2 style="font-size:18px;margin:20px 0 6px">이메일 인증코드</h2>
    <p style="color:#6B6B6B;font-size:14px;margin:0 0 20px">아래 인증코드를 입력해 주세요. (5분 후 만료)</p>
    <div style="font-size:32px;font-weight:800;letter-spacing:8px;background:#FFF8E6;color:#1A1A1A;text-align:center;padding:18px;border-radius:12px">${code}</div>
    <p style="color:#9A9A9A;font-size:12px;margin-top:20px">본인이 요청하지 않았다면 이 메일을 무시하세요.</p>
  </div>`;
}

/** 인증코드 발송. 실제 전송 여부(sent)를 반환. */
export async function sendVerificationCode(email: string, code: string): Promise<{ sent: boolean }> {
  if (!transporter) {
    // dev 폴백 — 콘솔 출력
    // eslint-disable-next-line no-console
    console.log(`[domo-mail] (dev) ${email} 인증코드: ${code}`);
    return { sent: false };
  }
  await transporter.sendMail({
    from: mailFrom || mailUser,
    to: email,
    subject: '[DOMO] 이메일 인증코드',
    html: codeEmailHtml(code),
    text: `인증 코드는 ${code} 입니다.`,
  });
  return { sent: true };
}
