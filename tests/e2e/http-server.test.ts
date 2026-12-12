import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execa, type ExecaChildProcess } from 'execa';
import fetch from 'node-fetch';
import path from 'node:path';
import { createInterface } from 'node:readline';

describe.each([
    ['CLI', ['src/bin/cli.ts', 'server'], 'SSR server listening on'],
    ['direct entry', ['src/server.ts'], '@codemonster-ru/ssr-service running on'],
] as const)('%s HTTP server', (_name, args, logPrefix) => {
    let server: ExecaChildProcess;
    let boundUrl: URL;

    beforeAll(async () => {
        server = execa('tsx', [...args], {
            env: {
                MODE: 'development',
                PORT: '0',
                DEV_ROOT: path.resolve('playgrounds/vue'),
                DEV_ENTRY_SERVER: 'src/entry-server.ts',
            },
        });

        const lines = createInterface({ input: server.stdout! });
        for await (const line of lines) {
            const marker = `${logPrefix} http://`;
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
