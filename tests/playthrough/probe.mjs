import { Player, sleep } from "./telnet.mjs";
const p = new Player({ port: Number(process.argv[2] || 40991), log: t => process.stdout.write(t) });
await p.connect();
await sleep(1500);
for (const line of process.argv.slice(3)) { p.send(line); await p.settle(600); }
p.close();
