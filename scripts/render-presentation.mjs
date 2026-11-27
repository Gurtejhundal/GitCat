import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const fontFace = (family, file, weight) => `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${readFileSync(`docs/assets/fonts/${file}`).toString('base64')}) format('woff2');font-weight:${weight}}`;

// Decorative workflow illustration; not a recording or evidence of a live sync.
const render = animated => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600" role="img" aria-labelledby="title desc">
<title id="title">GitCat — your grind, committed.</title><desc id="desc">Your grind. Your repo. Your arc. An illustrative solve, review, commit workflow. You approve every push.</desc>
<style>
${fontFace('Bricolage Grotesque', 'bricolage-grotesque-latin-800-normal.woff2', 800)}
${fontFace('IBM Plex Mono', 'ibm-plex-mono-latin-400-normal.woff2', 400)}
text{font-family:'IBM Plex Mono',ui-monospace,monospace;fill:#F2F2F0}.display{font-family:'Bricolage Grotesque',Arial,sans-serif;font-weight:800;letter-spacing:-4px}.lime{fill:#C4F82A}.muted{fill:#A3A3A3}
${animated ? '.trace{stroke-dasharray:600;stroke-dashoffset:600;animation:trace 2s .4s ease-out forwards}.seal{opacity:0;animation:appear .4s 2.4s forwards}@keyframes trace{to{stroke-dashoffset:0}}@keyframes appear{to{opacity:1}}@media(prefers-reduced-motion:reduce){.trace{animation:none;stroke-dashoffset:0}.seal{animation:none;opacity:1}}' : ''}
</style>
<rect width="1200" height="600" rx="18" fill="#0C0C0C"/>
<rect x="1" y="1" width="1198" height="598" rx="17" fill="none" stroke="#343434"/>
<g transform="translate(46 36)"><path d="M0 12 8 0l12 8L32 0l8 12v22H0Z" fill="#C4F82A"/><path d="m8 20 5 4-5 4m24-8-5 4 5 4" fill="none" stroke="#0C0C0C" stroke-width="3"/><text x="54" y="30" font-size="40" class="display">gitcat<tspan class="lime">.</tspan></text></g>
<text x="1154" y="62" text-anchor="end" font-size="14" class="muted">SOLVE. SYNC. COMMIT.</text>
<text x="46" y="178" class="display" font-size="84">Your grind.</text>
<text x="46" y="268" class="display" font-size="84">Your repo.</text>
<g transform="rotate(-2 235 330)"><rect x="36" y="290" width="415" height="100" fill="#C4F82A"/><text x="48" y="368" class="display" font-size="84" style="fill:#0C0C0C">Your arc.</text></g>
<text x="46" y="433" font-size="16" class="muted">SMALL WINS. DISTINCT APPROACHES.</text>
<text x="46" y="460" font-size="16" class="muted">A PORTFOLIO THAT LOOKS LIKE YOU.</text>
<g transform="translate(618 138)">
<rect width="534" height="272" rx="8" fill="#161616" stroke="#484848"/>
<path d="M0 43h534" stroke="#343434"/>
<circle cx="20" cy="22" r="3" fill="#777"/><circle cx="32" cy="22" r="3" fill="#777"/><circle cx="44" cy="22" r="3" fill="#777"/>
<text x="64" y="27" font-size="12" class="muted">your-next-chapter / main</text>
<text x="24" y="83" font-size="15" class="lime">+ Hashing/LeetCode/0001-two-sum/</text>
<text x="42" y="112" font-size="15">hash-map.cpp</text>
<path d="M45 164H235Q270 164 270 194H480" fill="none" stroke="#343434" stroke-width="3"/>
<path class="trace" d="M45 164H235Q270 164 270 194H480" fill="none" stroke="#C4F82A" stroke-width="3"/>
<g fill="#0C0C0C" stroke="#C4F82A" stroke-width="3"><circle cx="45" cy="164" r="8"/><circle cx="206" cy="164" r="8"/><circle cx="455" cy="194" r="8"/></g>
<text x="24" y="207" font-size="12" class="muted">SOLVE</text><text x="179" y="207" font-size="12" class="muted">REVIEW</text><text x="425" y="236" font-size="12" class="lime">COMMIT</text>
</g>
<g class="seal" transform="rotate(5 987 450)"><rect x="844" y="419" width="300" height="61" rx="3" fill="#C4F82A"/><text x="994" y="457" text-anchor="middle" font-size="18" style="fill:#0C0C0C;font-weight:bold">YOU APPROVE THE PUSH.</text></g>
<path d="M46 512h1108" stroke="#343434"/>
<text x="46" y="552" font-size="13" class="muted">LOCAL FIRST / NO AUTO-PUSH / DEV BUILD</text>
<text x="1154" y="552" text-anchor="end" font-size="13" class="lime">LESS CHAOS. MORE YOU.</text>
</svg>\n`;
mkdirSync('docs/media', { recursive: true });
for (const [name, animated] of [['gitcat-motion', true], ['gitcat-static', false]]) writeFileSync(`docs/media/${name}.svg`, render(animated));
console.log('Rendered animated cover and static alternative.');
