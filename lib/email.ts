import nodemailer, { type Transporter } from "nodemailer";

let cached: Transporter | null = null;
let cachedFrom = "Urna Simulado <no-reply@urna.local>";

async function getTransporter(): Promise<Transporter> {
  if (cached) return cached;

  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (process.env.SMTP_FROM) cachedFrom = process.env.SMTP_FROM;

  if (host && port && user && pass) {
    cached = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: Number(port) === 465,
      auth: { user, pass },
    });
    return cached;
  }

  const test = await nodemailer.createTestAccount();
  cached = nodemailer.createTransport({
    host: test.smtp.host,
    port: test.smtp.port,
    secure: test.smtp.secure,
    auth: { user: test.user, pass: test.pass },
  });
  console.log("[email] usando Ethereal (dev). Login:", test.user);
  return cached;
}

export async function sendVerificationEmail(to: string, name: string, code: string): Promise<void> {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from: cachedFrom,
    to,
    subject: "Seu código de verificação — Urna Simulado",
    text: `Olá, ${name}.\n\nSeu código de verificação é: ${code}\n\nEle expira em 15 minutos.\n\nSe você não solicitou este cadastro, ignore esta mensagem.`,
    html: `
      <div style="font-family:system-ui,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b1220;color:#e5e7eb;border-radius:12px">
        <h1 style="font-size:20px;margin:0 0 8px">Urna Simulado</h1>
        <p style="margin:0 0 16px">Olá, <strong>${name}</strong>.</p>
        <p style="margin:0 0 16px">Seu código de verificação é:</p>
        <div style="font-size:40px;letter-spacing:12px;font-weight:700;text-align:center;padding:20px;background:#111827;border-radius:12px;color:#2563eb">${code}</div>
        <p style="margin:16px 0 0;color:#9ca3af;font-size:13px">Ele expira em 15 minutos. Se você não solicitou este cadastro, ignore esta mensagem.</p>
      </div>
    `,
  });

  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) {
    console.log(`[email] preview p/ ${to}:`, preview);
  }
}

export function randomSixDigitCode(): string {
  return String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
}
