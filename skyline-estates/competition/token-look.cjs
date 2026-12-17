'use strict';
// A player's token for online rooms: which token, its rarity level (1 Common … 6 Chaotic) and, for Chaotic tokens, the
// fused donor (Token Forge, same family only). Casual rooms play these perks; ranked Duels show the look only (perks off).
// Levels are reported by the device, which is why ranked play keeps perks equal. Families match TOKEN_FAMILY in game.html.
const FAMILY={'🚌':'road','🛺':'road','🏍️':'road','🚕':'road','🚂':'road','⛵':'sky','🛶':'sky','🦅':'sky','✈️':'sky','🚀':'sky','🎆':'sky','🥁':'culture','🍲':'culture','🐎':'culture','🎭':'culture','👑':'culture','🛢️':'culture'};
function look(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const tok=raw.tok;if(typeof tok!=='string'||!Object.hasOwn(FAMILY,tok))return null;
  const tl=Number.isInteger(raw.tl)&&raw.tl>=1&&raw.tl<=6?raw.tl:1;
  const fx=tl===6&&typeof raw.fx==='string'&&raw.fx!==tok&&Object.hasOwn(FAMILY,raw.fx)&&FAMILY[raw.fx]===FAMILY[tok]?raw.fx:null;
  return fx?{tok,tl,fx}:{tok,tl}}
module.exports={FAMILY,look};
