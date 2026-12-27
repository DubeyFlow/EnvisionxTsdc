// Original abstract artwork. No publisher logos, official game art or real QR clues.
export function artwork(kind){
 const shapes={
 ludo:'<path d="M40 40h120v120H40zm200 0h120v120H240zM40 240h120v120H40zm200 0h120v120H240z"/><circle cx="200" cy="200" r="35"/><circle cx="100" cy="100" r="20"/><circle cx="300" cy="300" r="20"/>',
 signals:'<path d="M25 25h100v100H25zm250 0h100v100H275zM25 275h100v100H25zM170 25v150h90v85H170v115m205-205H275v90h100v115"/><path d="M0 200h400" class="scan-stroke"/>',
 orbit:'<ellipse cx="200" cy="200" rx="185" ry="65" transform="rotate(-35 200 200)"/><circle cx="200" cy="200" r="100"/><path d="M200 50v50m0 200v50M50 200h50m200 0h50"/>',
 dossier:'<path d="M35 35h330v330H35zM65 280l70-90 60 45 60-120 80 30M65 70h120M65 100h75"/><circle cx="255" cy="115" r="25"/>',
 remix:'<path d="M15 110l110-90 40 120L290 25l-20 135 110 35-130 65 25 120-115-75L35 365l50-140z"/><circle cx="170" cy="190" r="18"/><circle cx="250" cy="180" r="18"/><path d="M150 245q60 65 120-5"/>',
 debug:'<path d="M40 80l-30 120 90 90M360 80l30 120-90 90M250 50L150 350"/><rect x="130" y="120" width="140" height="170" rx="50"/><path d="M100 160h200M100 240h200"/>',
 blueprint:'<path d="M30 40h340v320H30zM30 110h340M140 110v250M170 150h160v70H170zM170 250h60v80h-60zm90 0h70v80h-70zM60 65h20m20 0h20"/>',
 illusion:Array.from({length:6},(_,i)=>`<rect x="${20+i*25}" y="${20+i*25}" width="${360-i*50}" height="${360-i*50}" transform="rotate(${i*8} 200 200)"/>`).join(''),
 tactical:'<path d="M40 40l160 220L360 40v160L200 365 40 200zM200 20v80M20 200h80m200 0h80"/>',
 ink:'<circle cx="200" cy="200" r="150"/><path d="M40 300L300 40l60 60-260 260-60-60zM70 330l-30 30M200 0v400M0 200h400"/>',
 squad:'<path d="M30 100l70-60 70 60-70 100zM230 100l70-60 70 60-70 100zM30 300l70-60 70 60-70 100zM230 300l70-60 70 60-70 100zM200 120v160M120 200h160"/>',
 pitch:'<path d="M30 30h340v340H30zM30 200h340M30 100h70v200H30m340-200h-70v200h70"/><circle cx="200" cy="200" r="65"/>',
 versus:'<path d="M30 40l90 260 70-260M230 70h140L240 300h140M5 340h390"/><path d="M200 0v400" stroke-dasharray="15 12"/>',
 stage:'<path d="M20 20h360v320H20zM20 20l90 160-90 160m360-320-90 160 90 160M200 160v120m-50 0h100M25 365h350"/><rect x="165" y="55" width="70" height="120" rx="35"/>'
 };
 return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="7" aria-hidden="true">${shapes[kind]||shapes.tactical}</svg>`;
}
