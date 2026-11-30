/* Copyright (c) 2026 The Firefox 158 Fedora contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Observe the browser's first TLS message on a fresh loopback port; no certificate setup is needed.
import { once } from 'node:events';
import { createServer, type AddressInfo, type Socket } from 'node:net';
import { getExtensionData, readTlsClientHello, type TlsClientHelloMessage } from 'read-tls-client-hello';

function describeHello(hello: TlsClientHelloMessage) {
  return {
    status: 'observed' as const,
    supportedVersions: getExtensionData(hello, 'supported_versions')?.versions ?? [hello.version],
    cipherSuites: hello.cipherSuites,
    extensions: hello.extensions.map(extension => extension.id),
    supportedGroups: getExtensionData(hello, 'supported_groups')?.groups ?? [],
    signatureAlgorithms: getExtensionData(hello, 'signature_algorithms')?.algorithms ?? [],
    alpn: getExtensionData(hello, 'alpn')?.protocols ?? [],
  };
}

export type TlsReport = ReturnType<typeof describeHello> | { status: 'not-observed' | 'unreadable' };

export async function startTlsProbe() {
  let report: TlsReport = { status: 'not-observed' };
  const sockets = new Set<Socket>();
  const server = createServer(async socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setTimeout(3000, () => socket.destroy());
    try {
      const hello = await readTlsClientHello(socket);
      report = describeHello(hello);
    } catch {
      if (report.status !== 'observed')
        report = { status: 'unreadable' };
    } finally {
      socket.destroy();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  const deadline = setTimeout(finish, 15000);
  function finish() {
    clearTimeout(deadline);
    if (server.listening)
      server.close();
    for (const socket of sockets)
      socket.destroy();
    return report;
  }
  return { url: `https://127.0.0.1:${port}/`, finish };
}
