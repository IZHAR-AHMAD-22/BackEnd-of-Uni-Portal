// Dev-mode "email sender" — logs to the console instead of sending real mail.
// Swap the body of sendEmail() for nodemailer (or any provider) once SMTP
// credentials are available; callers never need to change.
export async function sendEmail({ to, subject, text }) {
  console.log(`\n[email] → ${to}\nSubject: ${subject}\n${text}\n`);
  return { queued: true };
}

export function verificationEmail(token) {
  return {
    subject: "Verify your EduSphere account",
    text: `Welcome to EduSphere University! Verify your email using this link:\n\n${process.env.CLIENT_URL || "http://localhost:5173"}/verify-email?token=${token}\n\nThis link expires in 24 hours.`,
  };
}

export function passwordResetEmail(token) {
  return {
    subject: "Reset your EduSphere password",
    text: `We received a request to reset your password. Use this link to continue:\n\n${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}\n\nIf you didn't request this, you can ignore this email. This link expires in 1 hour.`,
  };
}
