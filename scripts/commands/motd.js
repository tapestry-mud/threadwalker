import * as tapestry from "@tapestry/engine";

// Two blocks so the same lettering fits both wide and narrow terminals.
const letters = [
    [" _____ _   _ ____  _____    _    ____", "__        ___    _     _  _______ ____"],
    ["|_   _| | | |  _ \\| ____|  / \\  |  _ \\", "\\ \\      / / \\  | |   | |/ / ____|  _ \\"],
    ["  | | | |_| | |_) |  _|   / _ \\ | | | |", " \\ \\ /\\ / / _ \\ | |   | ' /|  _| | |_) |"],
    ["  | | |  _  |  _ \\| |___ / ___ \\| |_| |", "  \\ V  V / ___ \\| |___| . \\| |___|  _ \\"],
    ["  |_| |_| |_|_| \\_\\_____/_/   \\_\\____/", "   \\_/\\_/_/   \\_\\_____|_|\\_\\_____|_| \\_\\"]
];

function banner(width) {
    const wide = width >= 80;
    const lines = [];
    function draw(text, size, tag) {
        const indent = " ".repeat(Math.max(0, Math.floor((width - size) / 2)));
        lines.push(indent + "<" + tag + ">" + text + "</" + tag + ">");
    }
    function word(part) {
        for (const [left, right] of letters) {
            if (part === "both") {
                draw(left.padEnd(39) + right, 79, "highlight");
            } else {
                draw(part === "left" ? left : right, 40, "highlight");
            }
        }
    }
    if (wide) {
        word("both");
        draw("           _.-.          .-._          _.-.", 79, "tw.weave");
        draw("   ~~~~---'    '---.  .-'    '---.  .-'    '-------<tw.heading>(</tw.heading>o<tw.heading>======================></tw.heading>", 79, "tw.weave");
        draw("                    \\/            \\/", 79, "tw.weave");
    } else if (width > 40) {
        word("left");
        draw("  ~~~---._.---~~---<tw.heading>(</tw.heading>o<tw.heading>===============></tw.heading>", 40, "tw.weave");
        word("right");
    } else {
        draw("THREADWALKER", 12, "highlight");
    }
    return lines.join("\r\n");
}

tapestry.commands.register({
    name: "motd",
    override: true,
    roles: ["player"],
    args: {},
    handler: function (actor) {
        const width = Math.min(80, tapestry.ui.width(actor.entityId) || 80);
        tapestry.world.sendVisual(actor.entityId, "\r\n" + banner(width) + "\r\n\r\n");

        const first = "The Loom is silent.";
        const second = "One thread still sings.";
        const length = first.length + 1 + second.length;
        const indent = " ".repeat(Math.max(0, Math.floor((width - length) / 2)));
        const gap = width > length ? " " : "\r\n";
        actor.send(indent + first + gap + "<tw.weave>" + second + "</tw.weave>\r\n\r\n");

        const credits = ["<subtle>[ Packs ]</subtle>"];
        for (const pack of tapestry.packs.list()) {
            const name = (pack.displayName || pack.name) + " v" + pack.version;
            const label = width >= 60 ? name.padEnd(30) : name;
            const byline = pack.author ? "by " + pack.author : "";
            const separator = label.length + byline.length + 3 < width ? " " : "\r\n    ";
            credits.push("  " + (byline ? label + separator + byline : name));
        }
        actor.send(credits.join("\r\n") + "\r\n");
    }
});
