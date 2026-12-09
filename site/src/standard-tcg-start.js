// Standard TEF–DLR, December 2026. Heuristic preferences, not observed coin-toss statistics.
export const STANDARD_START = Object.freeze({
 'dragapult-hammers': 'first', 'alakazam-clefairy': 'first', 'basic-box': 'situational',
 'slowking': 'situational', 'mega-excadrill': 'second', 'ns-zoroark': 'first',
 'hydrapple': 'first', 'mega-lucario': 'first',
});
export function standardPrefersFirst(own, opponent){
 if(own==='mega-excadrill')return false;
 if(own==='basic-box')return !['mega-excadrill','hydrapple','slowking'].includes(opponent);
 if(own==='slowking')return !['mega-excadrill','hydrapple'].includes(opponent);
 return true;
}
