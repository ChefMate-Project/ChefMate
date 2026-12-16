import "server-only";
import net from "node:net";
import tls from "node:tls";
import type { Duplex } from "node:stream";

interface OtpDeliveryParams {
  channel: "gmail" | "mobile";
  target: string;
  otp: string;
  username: string;
}

class SmtpClient {
  private buffer = "";
  private socket: Duplex;
  private waiter: {
    resolve: (reply: { code: number; text: string }) => void;
    reject: (err: Error) => void;
  } | null = null;
  private queuedError: Error | null = null;

  constructor(socket: Duplex) {
    this.socket = socket;
    this.attachListeners(socket);
  }

  private attachListeners(socket: Duplex) {
    socket.on("data", this.onData);
    socket.on("error", this.onError);
    socket.on("close", this.onClose);
  }

  private detachListeners(socket: Duplex) {
    socket.off("data", this.onData);
    socket.off("error", this.onError);
    socket.off("close", this.onClose);
  }

  public upgradeToTls(tlsSocket: tls.TLSSocket) {
    this.detachListeners(this.socket);
    this.buffer = "";
    this.queuedError = null;
    this.socket = tlsSocket;
    this.attachListeners(tlsSocket);
  }

  private onData = (chunk: Buffer) => {
    this.buffer += chunk.toString("utf8");
    this.tryFlushReply();
  };

  private onError = (err: Error) => {
    this.queuedError = err;
    if (this.waiter) {
      const w = this.waiter;
      this.waiter = null;
      w.reject(err);
    }
  };

  private onClose = () => {
    const err = new Error("SMTP connection closed unexpectedly.");
    if (!this.queuedError) this.queuedError = err;
    if (this.waiter) {
      const w = this.waiter;
      this.waiter = null;
      w.reject(this.queuedError);
    }
  };

  private tryFlushReply() {
    if (!this.waiter) return;
    const lines = this.buffer.split(/\r?\n/);
    // Complete lines end with \n, so lines[lines.length - 1] is the incomplete trailing fragment
    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i];
      if (/^\d{3} /.test(line)) {
        const consumedText = lines.slice(0, i + 1).join("\n").trim();
        this.buffer = lines.slice(i + 1).join("\n");
        const w = this.waiter;
        this.waiter = null;
        w.resolve({ code: Number(line.slice(0, 3)), text: consumedText });
        return;
      }
    }
  }

  public readReply(): Promise<{ code: number; text: string }> {
    if (this.queuedError) return Promise.reject(this.queuedError);
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
      this.tryFlushReply();
    });
  }

  public async sendCommand(command: string, expectedCodes: number[]) {
    this.socket.write(`${command}\r\n`);
    const reply = await this.readReply();
    if (!expectedCodes.includes(reply.code)) {
      throw new Error(`SMTP error (${reply.code}): ${reply.text}`);
    }
    return reply;
  }

  public writeRaw(raw: string) {
    this.socket.write(raw);
  }

  public close() {
    this.detachListeners(this.socket);
    this.socket.destroy();
  }
}

async function deliverSmtpSession(
  client: SmtpClient,
  user: string,
  appPassword: string,
  toEmail: string,
  otp: string,
  username: string
) {
  await client.sendCommand("AUTH LOGIN", [334]);
  await client.sendCommand(Buffer.from(user).toString("base64"), [334]);
  await client.sendCommand(Buffer.from(appPassword).toString("base64"), [235]);
  await client.sendCommand(`MAIL FROM:<${user}>`, [250]);
  await client.sendCommand(`RCPT TO:<${toEmail}>`, [250, 251]);
  await client.sendCommand("DATA", [354]);

  const body = [
    `From: ChefMate <${user}>`,
    `To: <${toEmail}>`,
    "Subject: Your ChefMate Verification OTP",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    `Hello @${username},`,
    "",
    `Your ChefMate verification OTP is: ${otp}`,
    "",
    "This code expires in 5 minutes. Do not share it with anyone.",
    "",
    "— ChefMate Kitchen Studio",
    ".",
  ].join("\r\n");

  client.writeRaw(`${body}\r\n`);
  const dataReply = await client.readReply();
  if (dataReply.code !== 250) {
    throw new Error(`Failed to send email (${dataReply.code}): ${dataReply.text}`);
  }
  await client.sendCommand("QUIT", [221]).catch(() => undefined);
}

async function sendViaGmailPort465(user: string, appPassword: string, toEmail: string, otp: string, username: string) {
  const rawSocket = net.connect({
    host: "smtp.gmail.com",
    port: 465,
    family: 4,
    timeout: 15000,
  });

  let client: SmtpClient | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      rawSocket.once("connect", () => resolve());
      rawSocket.once("error", reject);
      rawSocket.once("timeout", () => reject(new Error("Gmail SMTP (465) TCP connection timed out.")));
    });

    const socket = tls.connect({
      socket: rawSocket,
      servername: "smtp.gmail.com",
      timeout: 15000,
    });
    client = new SmtpClient(socket);

    await new Promise<void>((resolve, reject) => {
      socket.once("secureConnect", () => resolve());
      socket.once("error", reject);
      socket.once("timeout", () => reject(new Error("Gmail SMTP (465) connection timed out.")));
    });

    const greeting = await client.readReply();
    if (greeting.code !== 220) throw new Error(`Unexpected SMTP greeting (${greeting.code})`);
    await client.sendCommand("EHLO chefmate.local", [250]);
    await deliverSmtpSession(client, user, appPassword, toEmail, otp, username);
  } finally {
    if (client) client.close();
    else rawSocket.destroy();
  }
}

async function sendViaGmailPort587(user: string, appPassword: string, toEmail: string, otp: string, username: string) {
  const rawSocket = net.connect({
    host: "smtp.gmail.com",
    port: 587,
    family: 4,
    timeout: 15000,
  });
  const client = new SmtpClient(rawSocket);

  try {
    await new Promise<void>((resolve, reject) => {
      rawSocket.once("connect", () => resolve());
      rawSocket.once("error", reject);
      rawSocket.once("timeout", () => reject(new Error("Gmail SMTP (587) connection timed out.")));
    });

    const greeting = await client.readReply();
    if (greeting.code !== 220) throw new Error(`Unexpected SMTP greeting (${greeting.code})`);
    await client.sendCommand("EHLO chefmate.local", [250]);
    await client.sendCommand("STARTTLS", [220]);

    const tlsSocket = tls.connect({
      socket: rawSocket,
      servername: "smtp.gmail.com",
      timeout: 15000,
    });
    client.upgradeToTls(tlsSocket);

    await new Promise<void>((resolve, reject) => {
      tlsSocket.once("secureConnect", () => resolve());
      tlsSocket.once("error", reject);
      tlsSocket.once("timeout", () => reject(new Error("Gmail STARTTLS handshake timed out.")));
    });

    await client.sendCommand("EHLO chefmate.local", [250]);
    await deliverSmtpSession(client, user, appPassword, toEmail, otp, username);
  } finally {
    client.close();
  }
}

async function sendViaGmailSmtp(toEmail: string, otp: string, username: string) {
  const user = (process.env.GMAIL_SMTP_USER || "").trim();
  const appPassword = (process.env.GMAIL_SMTP_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!user || !appPassword) return false;

  try {
    await sendViaGmailPort465(user, appPassword, toEmail, otp, username);
    return true;
  } catch (err465) {
    // Fallback to STARTTLS on port 587 if port 465 is blocked/reset by ISP or antivirus
    try {
      await sendViaGmailPort587(user, appPassword, toEmail, otp, username);
      return true;
    } catch (err587) {
      const msg = err587 instanceof Error ? err587.message : String(err465);
      throw new Error(`Gmail SMTP failed: ${msg}`);
    }
  }
}

async function sendViaResend(toEmail: string, otp: string, username: string) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) return false;

  const from = (process.env.OTP_FROM_EMAIL || "ChefMate <onboarding@resend.dev>").trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [toEmail],
      subject: "Your ChefMate Verification OTP",
      text: `Hello @${username},\n\nYour ChefMate verification OTP is: ${otp}\n\nThis code expires in 5 minutes.`,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Email OTP provider failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return true;
}

async function sendViaTwilio(toMobile: string, otp: string) {
  const sid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const from = (process.env.TWILIO_PHONE_NUMBER || "").trim();
  if (!sid || !token || !from) return false;

  const params = new URLSearchParams({
    To: toMobile,
    From: from,
    Body: `Your ChefMate verification OTP is ${otp}. Valid for 5 minutes.`,
  });

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`SMS OTP delivery failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return true;
}

async function sendViaFast2Sms(toMobile: string, otp: string) {
  const apiKey = (process.env.FAST2SMS_API_KEY || "").trim();
  if (!apiKey) return false;

  const tenDigit = toMobile.replace(/^\+91/, "").replace(/\D/g, "");
  const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: {
      authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      route: "otp",
      variables_values: otp,
      numbers: tenDigit,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Fast2SMS delivery failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return true;
}

export async function deliverOtp({ channel, target, otp, username }: OtpDeliveryParams): Promise<void> {
  if (channel === "gmail") {
    if (await sendViaGmailSmtp(target, otp, username)) return;
    if (await sendViaResend(target, otp, username)) return;
    throw new Error(
      "Gmail OTP delivery is not configured. Set GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD (or RESEND_API_KEY) in .env.local and restart the server."
    );
  }

  if (await sendViaTwilio(target, otp)) return;
  if (await sendViaFast2Sms(target, otp)) return;
  throw new Error(
    "Mobile SMS OTP delivery is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER (or FAST2SMS_API_KEY) in .env.local and restart the server."
  );
}
