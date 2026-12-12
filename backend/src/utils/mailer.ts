import nodemailer from "nodemailer";
import Handlebars from "handlebars";

// Dibuat sekali, dipakai ulang untuk setiap email.
// Port 587 = STARTTLS, jadi secure: false (port 465 baru pakai true).
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendMail(
  to: string,
  subject: string,
  template: string,
  data: Record<string, unknown>,
) {
  const html = Handlebars.compile(template)(data);
  await transporter.sendMail({
    from: `"eNap" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
}
