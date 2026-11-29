import net from 'node:net';
import tls from 'node:tls';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  to: string;
  secure?: boolean;
  timeoutMs?: number;
  rejectUnauthorized?: boolean;
}

export interface SmtpMessage {
  subject: string;
  body: string;
}

export interface SmtpReply {
  code: number;
  lines: string[];
  raw: string;
}

export function sanitizeHeaderValue(val: string): string {
  return String(val ?? '').replace(/[\r\n\0]+/g, ' ').trim();
}

export function dotStuffSmtpBody(body: string): string {
  return body
    .replace(/\r?\n/g, '\r\n')
    .split('\r\n')
    .map((line) => (line.startsWith('.') ? `.${line}` : line))
    .join('\r\n');
}

class SocketLineSession {
  private buffer = '';
  private closed = false;
  private waiter: ((reply: SmtpReply) => void) | null = null;
  private rejecter: ((err: Error) => void) | null = null;
  private queuedLines: string[] = [];

  constructor(private socket: net.Socket | tls.TLSSocket, private timeoutMs: number) {
    this.attachSocket(socket);
  }

  private attachSocket(sock: net.Socket | tls.TLSSocket) {
    sock.setTimeout(this.timeoutMs);
    sock.on('data', this.onData);
    sock.on('error', this.onError);
    sock.on('timeout', this.onTimeout);
    sock.on('close', this.onClose);
  }

  private detachSocket(sock: net.Socket | tls.TLSSocket) {
    sock.off('data', this.onData);
    sock.off('error', this.onError);
    sock.off('timeout', this.onTimeout);
    sock.off('close', this.onClose);
  }

  private onData = (chunk: Buffer) => {
    this.buffer += chunk.toString('utf8');
    this.processBuffer();
  };

  private onError = (err: Error) => {
    this.fail(err);
  };

  private onTimeout = () => {
    this.fail(new Error('SMTP connection timed out'));
  };

  private onClose = () => {
    if (!this.closed && this.rejecter) {
      this.fail(new Error('SMTP socket closed unexpectedly'));
    }
  };

  private fail(err: Error) {
    if (this.rejecter) {
      const rej = this.rejecter;
      this.waiter = null;
      this.rejecter = null;
      rej(err);
    }
  }

  private processBuffer() {
    if (!this.waiter) return;
    while (true) {
      const idx = this.buffer.indexOf('\n');
      if (idx === -1) break;
      const line = this.buffer.slice(0, idx).replace(/\r$/, '');
      this.buffer = this.buffer.slice(idx + 1);
      if (!line) continue;
      this.queuedLines.push(line);

      // Final line in SMTP reply uses a space after the 3-digit status code (e.g. "250 OK"),
      // whereas intermediate multi-line entries use a hyphen ("250-PIPELINING").
      const finalMatch = line.match(/^(\d{3})(?:\s(.*))?$/);
      if (finalMatch && line[3] !== '-') {
        const code = Number(finalMatch[1]);
        const lines = [...this.queuedLines];
        this.queuedLines = [];
        const resolve = this.waiter;
        this.waiter = null;
        this.rejecter = null;
        resolve({ code, lines, raw: lines.join('\n') });
        return;
      }
    }
  }

  readReply(): Promise<SmtpReply> {
    if (this.closed) return Promise.reject(new Error('SMTP session already closed'));
    return new Promise<SmtpReply>((resolve, reject) => {
      this.waiter = resolve;
      this.rejecter = reject;
      this.processBuffer();
    });
  }

  async command(cmd: string, expectedCodes: number[]): Promise<SmtpReply> {
    this.socket.write(`${cmd}\r\n`);
    const reply = await this.readReply();
    if (!expectedCodes.includes(reply.code)) {
      throw new Error(`SMTP command "${cmd.split(' ')[0]}" failed with ${reply.code}: ${reply.raw}`);
    }
    return reply;
  }

  async upgradeToTls(host: string, rejectUnauthorized = true): Promise<void> {
    const plain = this.socket;
    this.detachSocket(plain);
    this.buffer = '';
    this.queuedLines = [];

    const tlsSocket = await new Promise<tls.TLSSocket>((resolve, reject) => {
      const upgraded = tls.connect(
        {
          socket: plain,
          servername: net.isIP(host) ? undefined : host,
          rejectUnauthorized,
        },
        () => resolve(upgraded)
      );
      upgraded.once('error', reject);
      upgraded.setTimeout(this.timeoutMs, () => {
        upgraded.destroy(new Error('SMTP STARTTLS handshake timed out'));
      });
    });

    this.socket = tlsSocket;
    this.attachSocket(tlsSocket);
  }

  writeRaw(payload: string) {
    this.socket.write(payload);
  }

  destroy() {
    this.closed = true;
    try {
      this.socket.destroy();
    } catch {}
  }
}

export async function sendSmtpMail(config: SmtpConfig, message: SmtpMessage): Promise<boolean> {
  const host = config.host.trim();
  const user = config.user.trim();
  const pass = config.pass;
  const to = sanitizeHeaderValue(config.to);
  const port = Number(config.port || 587);
  const timeoutMs = config.timeoutMs ?? 6000;
  const rejectUnauthorized = config.rejectUnauthorized ?? true;

  if (!host || !user || !pass || !to || !Number.isInteger(port) || port <= 0) {
    return false;
  }

  const useImplicitTls = config.secure ?? port === 465;

  const servername = net.isIP(host) ? undefined : host;

  const initialSocket = await new Promise<net.Socket | tls.TLSSocket>((resolve, reject) => {
    const sock = useImplicitTls
      ? tls.connect({ host, port, servername, rejectUnauthorized }, () => resolve(sock))
      : net.connect({ host, port }, () => resolve(sock));
    sock.setTimeout(timeoutMs, () => {
      sock.destroy(new Error('SMTP initial connect timed out'));
    });
    sock.once('error', reject);
  });

  const session = new SocketLineSession(initialSocket, timeoutMs);

  try {
    const greeting = await session.readReply();
    if (greeting.code !== 220) {
      throw new Error(`Unexpected SMTP greeting ${greeting.code}`);
    }

    const ehlo = await session.command('EHLO worldcalculator.local', [250]);

    if (!useImplicitTls) {
      const supportsStartTls = ehlo.lines.some((l) => /STARTTLS/i.test(l));
      if (!supportsStartTls && port === 587) {
        throw new Error('SMTP server on port 587 does not advertise STARTTLS; refusing plaintext auth.');
      }
      if (supportsStartTls) {
        await session.command('STARTTLS', [220]);
        await session.upgradeToTls(host, rejectUnauthorized);
        await session.command('EHLO worldcalculator.local', [250]);
      }
    }

    await session.command('AUTH LOGIN', [334]);
    await session.command(Buffer.from(user, 'utf8').toString('base64'), [334]);
    await session.command(Buffer.from(pass, 'utf8').toString('base64'), [235]);

    const cleanFrom = sanitizeHeaderValue(user);
    await session.command(`MAIL FROM:<${cleanFrom}>`, [250]);
    await session.command(`RCPT TO:<${to}>`, [250, 251]);
    await session.command('DATA', [354]);

    const subject = sanitizeHeaderValue(message.subject);
    const body = dotStuffSmtpBody(message.body);
    const payload =
      `From: World Calculator <${cleanFrom}>\r\n` +
      `To: <${to}>\r\n` +
      `Subject: ${subject}\r\n` +
      `Content-Type: text/plain; charset=UTF-8\r\n` +
      `\r\n` +
      `${body}\r\n.\r\n`;

    session.writeRaw(payload);
    const dataReply = await session.readReply();
    if (dataReply.code !== 250) {
      throw new Error(`SMTP DATA rejected with ${dataReply.code}`);
    }

    try {
      await session.command('QUIT', [221, 250]);
    } catch {
      // Some relays close immediately after DATA acceptance
    }
    return true;
  } finally {
    session.destroy();
  }
}
