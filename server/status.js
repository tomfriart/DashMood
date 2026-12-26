import http from 'node:http';
import https from 'node:https';

// HEAD request; any answer below 500 counts as up. Self-signed certificates are accepted.
export function checkStatus(url, timeout = 3000) {
  return new Promise(resolve => {
    const down = () => resolve({ up: false });
    try {
      const target = new URL(url);
      if (!['http:', 'https:'].includes(target.protocol)) return down();
      const client = target.protocol === 'https:' ? https : http;
      const req = client.request(target, {
        method: 'HEAD', rejectUnauthorized: false, agent: false, signal: AbortSignal.timeout(timeout),
        headers: { 'User-Agent': 'DashMood-status/2.0' },
      }, res => {
        res.destroy();
        resolve({ up: res.statusCode < 500, status: res.statusCode });
      });
      req.on('error', down);
      req.end();
    } catch {
      down();
    }
  });
}
