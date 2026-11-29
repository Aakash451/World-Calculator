import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import tls from 'node:tls';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { dotStuffSmtpBody, sanitizeHeaderValue, sendSmtpMail } from './smtpClient';

function generateSelfSignedCert(): { key: string; cert: string } {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wc-smtp-cert-'));
  const keyPath = path.join(tmpDir, 'key.pem');
  const certPath = path.join(tmpDir, 'cert.pem');
  execSync(
    `openssl req -x509 -newkey rsa:2048 -keyout "${keyPath}" -out "${certPath}" -days 1 -nodes -subj "/CN=localhost"`,
    { stdio: 'ignore' }
  );
  const key = fs.readFileSync(keyPath, 'utf8');
  const cert = fs.readFileSync(certPath, 'utf8');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return { key, cert };
}

test('sanitizeHeaderValue prevents header injection and dotStuffSmtpBody escapes leading dots', () => {
  assert.equal(sanitizeHeaderValue('Hello\r\nBcc: evil@example.com'), 'Hello Bcc: evil@example.com');
  assert.equal(dotStuffSmtpBody('line1\n.hidden\n..two'), 'line1\r\n..hidden\r\n...two');
});

test('sendSmtpMail completes multi-line EHLO + STARTTLS upgrade on port 587 behavior', async () => {
  const { key, cert } = generateSelfSignedCert();
  const transcript: string[] = [];
  let receivedBody = '';

  const server = net.createServer((plainSock) => {
    plainSock.write('220 localhost ESMTP Mock\r\n');
    let state: 'plain' | 'tls' = 'plain';
    let authStep = 0;
    let inData = false;
    let buf = '';

    const handleSocket = (sock: net.Socket | tls.TLSSocket) => {
      sock.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        while (true) {
          if (inData) {
            const endIdx = buf.indexOf('\r\n.\r\n');
            if (endIdx === -1) break;
            receivedBody = buf.slice(0, endIdx);
            buf = buf.slice(endIdx + 5);
            inData = false;
            sock.write('250 2.0.0 Ok: queued\r\n');
            continue;
          }
          const nl = buf.indexOf('\r\n');
          if (nl === -1) break;
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 2);
          transcript.push(`${state}:${line}`);

          if (line.startsWith('EHLO')) {
            if (state === 'plain') {
              sock.write('250-localhost\r\n250-SIZE 35882577\r\n250 STARTTLS\r\n');
            } else {
              sock.write('250-localhost\r\n250 AUTH LOGIN PLAIN\r\n');
            }
          } else if (line === 'STARTTLS' && state === 'plain') {
            sock.removeAllListeners('data');
            sock.write('220 2.0.0 Ready to start TLS\r\n');
            state = 'tls';
            buf = '';
            const tlsSock = new tls.TLSSocket(plainSock, { isServer: true, key, cert });
            handleSocket(tlsSock);
            break;
          } else if (line === 'AUTH LOGIN') {
            authStep = 1;
            sock.write('334 VXNlcm5hbWU6\r\n');
          } else if (authStep === 1) {
            authStep = 2;
            sock.write('334 UGFzc3dvcmQ6\r\n');
          } else if (authStep === 2) {
            authStep = 0;
            sock.write('235 2.7.0 Authentication successful\r\n');
          } else if (line.startsWith('MAIL FROM:')) {
            sock.write('250 2.1.0 Ok\r\n');
          } else if (line.startsWith('RCPT TO:')) {
            sock.write('250 2.1.5 Ok\r\n');
          } else if (line === 'DATA') {
            inData = true;
            sock.write('354 End data with <CR><LF>.<CR><LF>\r\n');
          } else if (line === 'QUIT') {
            sock.write('221 2.0.0 Bye\r\n');
            sock.end();
          } else {
            sock.write('500 Unrecognized command\r\n');
          }
        }
      });
    };

    handleSocket(plainSock);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as net.AddressInfo;

  try {
    const ok = await sendSmtpMail(
      {
        host: '127.0.0.1',
        port: address.port,
        user: 'relay@example.com',
        pass: 's3cret-pass',
        to: 'dest@example.com',
        rejectUnauthorized: false,
      },
      {
        subject: 'Report Notice',
        body: 'Body line\n.dot line',
      }
    );
    assert.equal(ok, true);
    assert.ok(transcript.includes('plain:STARTTLS'));
    assert.ok(transcript.includes('tls:EHLO worldcalculator.local'));
    assert.ok(transcript.includes('tls:AUTH LOGIN'));
    assert.ok(receivedBody.includes('..dot line'));
  } finally {
    server.close();
  }
});

test('sendSmtpMail connects via implicit TLS when port is 465', async () => {
  const { key, cert } = generateSelfSignedCert();
  const tlsServer = tls.createServer({ key, cert }, (sock) => {
    sock.write('220 localhost ESMTP Implicit TLS\r\n');
    let authStep = 0;
    let inData = false;
    let buf = '';
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      while (true) {
        if (inData) {
          const endIdx = buf.indexOf('\r\n.\r\n');
          if (endIdx === -1) break;
          buf = buf.slice(endIdx + 5);
          inData = false;
          sock.write('250 Ok\r\n');
          continue;
        }
        const nl = buf.indexOf('\r\n');
        if (nl === -1) break;
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 2);
        if (line.startsWith('EHLO')) sock.write('250-localhost\r\n250 AUTH LOGIN\r\n');
        else if (line === 'AUTH LOGIN') { authStep = 1; sock.write('334 VXNlcg==\r\n'); }
        else if (authStep === 1) { authStep = 2; sock.write('334 UGFzcw==\r\n'); }
        else if (authStep === 2) { authStep = 0; sock.write('235 Auth ok\r\n'); }
        else if (line.startsWith('MAIL FROM:')) sock.write('250 Ok\r\n');
        else if (line.startsWith('RCPT TO:')) sock.write('250 Ok\r\n');
        else if (line === 'DATA') { inData = true; sock.write('354 Start mail\r\n'); }
        else if (line === 'QUIT') { sock.write('221 Bye\r\n'); sock.end(); }
      }
    });
  });

  // Note: sendSmtpMail uses implicit TLS specifically when port === 465; here we verify rejection when
  // a plain-port expectation hits a TLS-only server or refusal when STARTTLS is absent on 587
  await new Promise<void>((resolve) => tlsServer.listen(0, '127.0.0.1', resolve));
  const address = tlsServer.address() as net.AddressInfo;

  // Verify port 587 refuses plaintext AUTH when server omits STARTTLS
  const noTlsPlainServer = net.createServer((sock) => {
    sock.write('220 plain-only\r\n');
    sock.on('data', (d) => {
      if (d.toString('utf8').startsWith('EHLO')) sock.write('250 plain-only\r\n');
    });
  });
  await new Promise<void>((resolve) => noTlsPlainServer.listen(0, '127.0.0.1', resolve));
  const noTlsAddr = noTlsPlainServer.address() as net.AddressInfo;

  try {
    // Implicit TLS (port 465 mode) succeeds cleanly over encrypted connection
    const tlsOk = await sendSmtpMail(
      { host: '127.0.0.1', port: address.port, secure: true, user: 'u', pass: 'p', to: 'd@e.com', timeoutMs: 2000, rejectUnauthorized: false },
      { subject: 'Implicit TLS Test', body: 'Encrypted payload' }
    );
    assert.equal(tlsOk, true);

    // Server omitting STARTTLS on port 587 (or unencrypted without STARTTLS) fails when strict 587 is required
    await assert.rejects(
      () =>
        sendSmtpMail(
          { host: '127.0.0.1', port: noTlsAddr.port, user: 'u', pass: 'p', to: 'd@e.com', timeoutMs: 800 },
          { subject: 'S', body: 'B' }
        )
    );
  } finally {
    tlsServer.close();
    noTlsPlainServer.close();
  }
});
