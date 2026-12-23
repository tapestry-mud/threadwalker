import * as tapestry from "@tapestry/engine";

// In ANSI order. The renderer also accepts dark-gray for bright-black.
const colors = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];

function sample(name) {
    // Leave names in the terminal default, even for black on black.
    return name.padEnd(16) + '<color bg="' + name + '">  </color> ' +
        '<color fg="' + name + '">READ BOARD</color>';
}

function row(text) {
    return { type: "text", content: "  " + text };
}

tapestry.commands.register({
    name: "colorpalette",
    aliases: ["colorpallet"],
    roles: ["player"],
    args: {},
    handler: function (actor) {
        const id = actor.entityId;
        const width = Math.min(tapestry.ui.width(id) || 80, 76);
        const sections = [{ rows: [{ type: "title", left: "Threadwalker  /  Terminal colors" }] }];
        if (width >= 68) {
            sections.push({ separatorAbove: "minor", rows: [
                row("Standard ANSI".padEnd(33) + "Bright ANSI"),
                ...colors.map(name => row(sample(name) + "    " + sample("bright-" + name)))
            ] });
        } else {
            for (const prefix of ["", "bright-"]) {
                sections.push({ separatorAbove: "minor", rows: [
                    row(prefix ? "Bright ANSI" : "Standard ANSI"),
                    ...colors.map(name => row(sample(prefix + name)))
                ] });
            }
        }
        sections.push({ separatorAbove: "minor", rows: [
            row("Current game colors"),
            row("Type <tw.command>READ BOARD</tw.command> in the <tw.heading>Academy</tw.heading>."),
            row("A <tw.weave>violet thread</tw.weave> binds you, <tw.gift>threadwalker</tw.gift>."),
            row("<highlight>Waystone Square</highlight>   <npc>guide</npc>   <player>traveler</player>"),
            row("<danger>STRIKE</danger>   <tw.command>SIDESTEP</tw.command>   <tw.discovery>The Last Thimble</tw.discovery>"),
            row("<subtle>HP</subtle> <hp>100/100</hp>   <subtle>Mana</subtle> <mana>50/50</mana>   <subtle>Mv</subtle> <mv>100/100</mv>")
        ] });
        const note = "Some terminals show bright colors as standard colors or plain text.";
        // Avoid clipping samples on very small screens. Let the client wrap.
        const chart = width < 46
            ? sections.map(section => section.rows.map(r => r.content || r.left).join("\r\n")).join("\r\n\r\n")
            : tapestry.ui.panel({ forEntity: id, width, sections });
        tapestry.world.sendVisual(id, "\r\n" + chart + "\r\n");
        actor.send("ANSI colors: " + colors.join(", ") + ".\r\n" + note + "\r\n");
    }
});
