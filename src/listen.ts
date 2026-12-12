import type { Application } from 'express';

export function listen(app: Application, port: number, report: (address: string) => void): void {
    // Keep Node's default wildcard bind for IPv4-only and dual-stack deployments.
    const server = app.listen(port, () => {
        const bound = server.address();

        if (bound && typeof bound !== 'string') {
            const host = bound.family === 'IPv6' ? `[${bound.address}]` : bound.address;
            report(`http://${host}:${bound.port}`);
        }
    });
}
