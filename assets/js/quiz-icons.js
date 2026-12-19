/* global window */
(function () {
  /**
   * Phonetic / mnemonic emoji anchors (language-neutral display).
   * `subs` keys match answer group index j (1 = first parenthetical blank).
   */
  window.QUIZ_MNEMONICS = {
    1: { main: '💀' },
    2: { main: '🌺' },
    3: { main: '🏃' },
    4: { main: '💧' },
    5: { main: '📻' },
    6: { main: '🧊' },
    7: { main: '✋', subs: { 1: '🎪', 2: '♾️🎪', 3: '⚔️' } },
    8: { main: '⭐' },
    9: { main: '🍖' },
    10: { main: '🐴' },
    11: { main: '⛪' },
    /** fe 🙏 + mur 🐱 → fémur */
    12: { main: '🙏🐱' },
    13: { main: '🎡' },
    14: { main: '🍐' },
    /** agua tibia → taza de té caliente */
    15: { main: '🍵' },
    16: {
      main: '🦶',
      subs: {
        1: '🔮👄',
        2: '⬜💀',
        3: '🪣',
        4: '🧑‍🚀',
        5: '🍰',
        6: '♾️🦶',
        7: '⚔️',
      },
    },
    17: { main: '🏛️' },
    /** hombre→hombro; compound = escápula 🏃 + húmero 💧 (like sacroilíaca ⛪🐴) */
    18: { main: '🧑', compound: '🏃💧' },
    19: { main: '🦾' },
    20: { main: '🪆' },
    21: { main: '💃' },
    22: { main: '⛪🐴' },
    23: { main: '🚫⚛️🍆' },
    24: { main: '🎡' },
    25: { main: '🛝' },
  };
})();