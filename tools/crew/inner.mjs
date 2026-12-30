// Runs inside the sealed box: the only way out is the socket to the local model. Started by give.mjs
import net from 'node:net';
import { spawn } from 'node:child_process';
net
  .createServer((c) => {
    const s = net.connect('/net.sock');
    c.pipe(s).pipe(c);
    c.on('error', () => s.destroy());
    s.on('error', () => c.destroy());
  })
  .listen(5290, '127.0.0.1', () => {
    const args = ['/qwen/node_modules/.bin/qwen', '--yolo', '-o', 'json', process.env.TASK];
    spawn('node', args, { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', (c) => process.exit(c ?? 1));
  });
