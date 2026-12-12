import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execa, type ExecaChildProcess } from 'execa';
import fetch from 'node-fetch';
import { createServer, type AddressInfo } from 'node:net';
import path from 'node:path';
import { createInterface } from 'node:readline';

describe.each([
    ['CLI', ['src/bin/cli.ts', 'server'], 'SSR server listening on'],
    ['direct entry', ['src/server.ts'], '@codemonster-ru/ssr-service running on'],
] as const)('%s HTTP server', (name, args, logPrefix) => {
    let server: ExecaChildProcess;
    let boundUrl: URL;
    let expectedPort: number | undefined;
    let cliStartupMarker = false;

    beforeAll(async () => {
        const launchArgs: string[] = [...args];
        const devRoot = path.resolve('playgrounds/vue');
        const devEntryServer = 'src/entry-server.ts';

        if (name === 'CLI') {
            expectedPort = await new Promise<number>((resolve, reject) => {
                const reservation = createServer();
                reservation.once('error', reject);
                reservation.listen(0, () => {
                    const { port } = reservation.address() as AddressInfo;
                    reservation.close(error => (error ? reject(error) : resolve(port)));
                });
            });
            launchArgs.push('--port', String(expectedPort), '--devRoot', devRoot, '--devEntryServer', devEntryServer);
        }

        server = execa('tsx', launchArgs, {
            env: {
                MODE: 'development',
                PORT: '0',
                DEV_ROOT: name === 'CLI' ? path.resolve('tests/fixtures/missing-root') : devRoot,
                DEV_ENTRY_SERVER: name === 'CLI' ? 'missing-entry.ts' : devEntryServer,
            },
        });

        const marker = `${logPrefix} http://`;
        const lines = createInterface({ input: server.stdout! });
        for await (const line of lines) {
            if (line.includes('SSR server started with config:')) {
                cliStartupMarker = true;
            }

            const start = line.indexOf(marker);

            if (start !== -1) {
                boundUrl = new URL(line.slice(start + logPrefix.length + 1));

                return;
            }
        }

        await server;
        throw new Error('Server exited before reporting its listening address');
    });

    afterAll(async () => {
        if (server) {
            server.kill('SIGTERM');
            await server.catch(() => undefined);
        }
    });

    it('reports the wildcard bind and serves POST /render on the reported port', async () => {
        expect(['0.0.0.0', '[::]']).toContain(boundUrl.hostname);
        expect(Number(boundUrl.port)).toBeGreaterThan(0);

        if (name === 'CLI') {
            expect(Number(boundUrl.port)).toBe(expectedPort);
            expect(cliStartupMarker).toBe(true);
        }

        const loopback = boundUrl.hostname === '[::]' ? '[::1]' : '127.0.0.1';
        const res = await fetch(`http://${loopback}:${boundUrl.port}/render`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                component: path.resolve(__dirname, 'fixtures/HelloWorld.vue'),
                props: { message: 'From server test' },
            }),
        });

        expect(res.status).toBe(200);
        expect(await res.text()).toContain('From server test');
    });
});
