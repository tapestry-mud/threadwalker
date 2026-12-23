// A small telnet player for end-to-end checks against a running village.
// It reads what a player would read: telnet negotiation and color codes are stripped.
import net from "node:net";

const IAC = 255, SB = 250, SE = 240;

export class Player {
    constructor({ host = "127.0.0.1", port, log = () => {} }) {
        this.host = host;
        this.port = port;
        this.log = log;
        this.text = "";
        this.mark = 0;
    }

    connect() {
        return new Promise((resolve, reject) => {
            this.socket = net.createConnection({ host: this.host, port: this.port }, resolve);
            this.socket.on("error", reject);
            this.socket.on("data", chunk => {
                const clean = strip(chunk);
                this.text += clean;
                this.log(clean);
            });
        });
    }

    // Everything received since the last send.
    get recent() { return this.text.slice(this.mark); }

    send(line) {
        this.mark = this.text.length;
        this.log("\n>>> " + line + "\n");
        this.socket.write(line + "\r\n");
    }

    // Wait until the text since the last send matches. Returns the match.
    async expect(pattern, { timeout = 8000, what = String(pattern) } = {}) {
        const started = Date.now();
        while (Date.now() - started < timeout) {
            const match = pattern.exec(this.recent);
            if (match) { return match; }
            await sleep(50);
        }
        throw new Error("Timed out waiting for " + what + "\n--- last output ---\n" + this.recent.slice(-1500));
    }

    // Send a line and wait for its answer.
    async say(line, pattern, options) {
        this.send(line);
        return this.expect(pattern, options);
    }

    // Send a line and return whatever arrives once the output goes quiet.
    async ask(line, quiet = 400) {
        this.send(line);
        await this.settle(quiet);
        return this.recent;
    }

    async settle(quiet = 400, timeout = 8000) {
        const started = Date.now();
        let size = -1;
        while (Date.now() - started < timeout) {
            if (this.text.length === size) { return; }
            size = this.text.length;
            await sleep(quiet);
        }
    }

    close() { this.socket?.destroy(); }
}

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function strip(chunk) {
    const out = [];
    for (let i = 0; i < chunk.length; i++) {
        const byte = chunk[i];
        if (byte !== IAC) { out.push(byte); continue; }
        const command = chunk[++i];
        if (command === IAC) { out.push(IAC); continue; }
        if (command === SB) {
            while (i < chunk.length && !(chunk[i] === IAC && chunk[i + 1] === SE)) { i++; }
            i++;
            continue;
        }
        if (command >= 251 && command <= 254) { i++; }
    }
    return Buffer.from(out).toString("latin1").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replace(/\r/g, "");
}
