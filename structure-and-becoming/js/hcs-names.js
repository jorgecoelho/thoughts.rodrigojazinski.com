/* Structure and Becoming, guided edition: every name the page prints, in one place (EXPERIENCE.md §9).
   Taken from the essay, version 1.0.0: Table 1 (trigrams), Tables B1 and B2 (modes), Table 7 (programmes),
   section 5.5 (route orders), Appendix C.9 (relations), decision D2 (the parts). Other scripts never spell
   these names; they index into this file. Step 1 holds what hcs-core.js and hcs-state.js need. */
(function (root) {
  "use strict";
  var NAMES = {
    title: "Structure and Becoming",
    subtitle: "Seeing and hearing the routes between two hexagrams",
    /* D2 */
    displayCube: "display cube",
    handheldCube: "handheld cube",
    theSet: "the set",
    /* Table 1, indexed by trigram value (bottom line = bit 0) */
    trigram: ["Earth", "Thunder", "Water", "Lake", "Mountain", "Fire", "Wind", "Heaven"],
    trigramPinyin: ["Kun", "Zhen", "Kan", "Dui", "Gen", "Li", "Xun", "Qian"],
    /* Table B2, indexed by tilt sector 0 to 6 */
    mode: ["Locrian", "Phrygian", "Aeolian", "Dorian", "Mixolydian", "Ionian", "Lydian"],
    /* Table 7, keyed by the programme's internal key */
    programme: { casting: "Casting", exploring: "Exploring", playing: "Playing", teaching: "Teaching" },
    /* Section 5.5 and C.3 */
    order: { BOTTOM_UP: "bottom-up", TOUCH: "touch order", TRIGRAM: "trigram order", SEEDED: "seeded order" },
    /* C.9, the "relation shown" field of a mark message */
    relation: {
      cloud: "cloud", neighbours: "neighbours", complement: "complement", inversion: "inversion",
      exchange: "trigram exchange", nuclear: "nuclear", kingWen: "King Wen sequence"
    },
    /* Sections 3.3 and 3.5: the two inside/outside rules and the operations' labels in figures */
    rule: { trigram: "trigram rule", positional: "positional rule" },
    inner: "inner", outer: "outer",
    operation: { inversion: "Inversion", complement: "Complement", exchange: "Trigram exchange", nuclear: "Nuclear hexagram" },
    illustration: "illustration",
    variant: function (n) { return "variant (Appendix F, D" + n + ")"; }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = NAMES;
  else root.HCS_NAMES = NAMES;
})(this);
