import * as tapestry from "@tapestry/engine";

// Rarity registration owns the artifact tag as well as its client color.
tapestry.rarity.register({
    key: "artifact", override: true, order: 4, visible: true,
    displayText: "Artifact", decorators: { left: "-==", right: "==-" },
    color: "bright-yellow", html: "text-ansi-bright-yellow"
});

// Only migrate the stock prompt. Leave player-written templates alone.
const stock = "<hp>[HP]: {hp}/{maxhp}</hp> | <mana>[Mana]: {mana}/{maxmana}</mana> | <mv>[Mv]: {mv}/{maxmv}</mv>> ";
const vitals = "<subtle>[HP]:</subtle> <hp>{hp}/{maxhp}</hp> | " +
    "<subtle>[Mana]:</subtle> <mana>{mana}/{maxmana}</mana> | " +
    "<subtle>[Mv]:</subtle> <mv>{mv}/{maxmv}</mv>> ";

function stylePrompt(evt) {
    const id = evt.sourceEntityId;
    if (!id) { return; }
    const current = tapestry.world.getProperty(id, "prompt_template");
    if (current == null || current === stock) {
        tapestry.world.setProperty(id, "prompt_template", vitals);
    }
}

tapestry.events.on("character.created", stylePrompt);
tapestry.events.on("player.login", stylePrompt);
