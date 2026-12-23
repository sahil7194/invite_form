import { ChangeDetectionStrategy, Component } from '@angular/core';
/* Illustrations drawn for the candidate form (see the design canvas). Decorative motion stops under reduced motion. */

@Component({
  selector: 'app-welcome-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<svg viewBox="0 0 560 470" width="100%" role="img" aria-label="A candidate profile at the centre, with identity, education, employment and address checks around it, each ticked off" style="position: relative; max-width: 560px; align-self: center; display: block">
<defs>
<linearGradient id="main-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef4ff"/></linearGradient>
<linearGradient id="main-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c9aff"/><stop offset="1" stop-color="#0052cc"/></linearGradient>
<linearGradient id="main-teal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#79e2f2"/><stop offset="1" stop-color="#00a3bf"/></linearGradient>
<filter id="main-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#000814" flood-opacity="0.45"/></filter>
</defs>
<circle cx="280" cy="236" r="200" fill="none" stroke="#4c9aff" stroke-opacity="0.22" stroke-dasharray="3 9"/>
<circle cx="280" cy="236" r="140" fill="none" stroke="#4c9aff" stroke-opacity="0.18"/>
<path d="M150 96 C200 120 220 150 232 176" fill="none" stroke="#79e2f2" stroke-width="2" stroke-dasharray="4 6" stroke-opacity="0.7"/>
<path d="M412 104 C370 126 350 150 332 176" fill="none" stroke="#79e2f2" stroke-width="2" stroke-dasharray="4 6" stroke-opacity="0.7"/>
<path d="M128 372 C180 352 210 330 228 300" fill="none" stroke="#79e2f2" stroke-width="2" stroke-dasharray="4 6" stroke-opacity="0.7"/>
<path d="M434 366 C384 350 356 330 336 300" fill="none" stroke="#79e2f2" stroke-width="2" stroke-dasharray="4 6" stroke-opacity="0.7"/>
<g filter="url(#main-sh)">
<rect x="196" y="136" width="168" height="200" rx="22" fill="url(#main-card)"/>
<rect x="196" y="136" width="168" height="62" rx="22" fill="url(#main-blue)"/>
<rect x="196" y="176" width="168" height="22" fill="url(#main-blue)"/>
<circle cx="280" cy="202" r="34" fill="#ffffff"/>
<circle cx="280" cy="202" r="28" fill="#e9f2ff"/>
<circle cx="280" cy="194" r="10" fill="#4c9aff"/>
<path d="M261 220c3-10 10-14 19-14s16 4 19 14" fill="#4c9aff"/>
<rect x="232" y="250" width="96" height="10" rx="5" fill="#172b4d"/>
<rect x="246" y="268" width="68" height="7" rx="3.5" fill="#c1c7d0"/>
<rect x="222" y="292" width="116" height="26" rx="13" fill="#e3fcef"/>
<circle cx="238" cy="305" r="7" fill="#36b37e"/>
<path d="M234.5 305l2.5 2.5 4.5-4.5" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="252" y="301" width="72" height="8" rx="4" fill="#79f2c0"/>
</g>
<g class="anim-bob" filter="url(#main-sh)"><rect x="70" y="48" width="132" height="58" rx="16" fill="#ffffff"/><rect x="82" y="60" width="34" height="34" rx="10" fill="#e9f2ff"/><g transform="translate(89 67)" fill="none" stroke="#0065ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="18" height="14" rx="2"/><circle cx="7" cy="9" r="2"/><path d="M4.5 14a3 3 0 0 1 5 0M13 8h3M13 12h3"/></g><rect x="124" y="66" width="56" height="8" rx="4" fill="#172b4d"/><rect x="124" y="80" width="40" height="6" rx="3" fill="#c1c7d0"/><circle cx="196" cy="54" r="11" fill="#36b37e"/><path d="M191 54l3 3 6-6" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="anim-bob-slow" filter="url(#main-sh)"><rect x="362" y="56" width="140" height="58" rx="16" fill="#ffffff"/><rect x="374" y="68" width="34" height="34" rx="10" fill="#f0edff"/><g transform="translate(381 75)" fill="none" stroke="#5243aa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8.5 10.7 5.2a1.6 1.6 0 0 0-1.4 0L2 8.5l7.3 3.3a1.6 1.6 0 0 0 1.4 0z"/><path d="M5 10.5v3a5 2.5 0 0 0 10 0v-3"/></g><rect x="416" y="74" width="64" height="8" rx="4" fill="#172b4d"/><rect x="416" y="88" width="44" height="6" rx="3" fill="#c1c7d0"/><circle cx="496" cy="62" r="11" fill="#36b37e"/><path d="M491 62l3 3 6-6" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="anim-bob-slow" filter="url(#main-sh)"><rect x="46" y="346" width="144" height="58" rx="16" fill="#ffffff"/><rect x="58" y="358" width="34" height="34" rx="10" fill="#e3fcef"/><g transform="translate(65 365)" fill="none" stroke="#00875a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="5" width="18" height="12" rx="2"/><path d="M13.5 17V3.5A1.5 1.5 0 0 0 12 2H8a1.5 1.5 0 0 0-1.5 1.5V17"/></g><rect x="100" y="364" width="70" height="8" rx="4" fill="#172b4d"/><rect x="100" y="378" width="48" height="6" rx="3" fill="#c1c7d0"/><circle cx="184" cy="352" r="11" fill="#ffab00"/><path d="M184 347v6l3 2" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
<g class="anim-bob" filter="url(#main-sh)"><rect x="372" y="340" width="136" height="58" rx="16" fill="#ffffff"/><rect x="384" y="352" width="34" height="34" rx="10" fill="#e6fcff"/><g transform="translate(391 359)" fill="none" stroke="#00849a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8.5c0 4.2-4.6 8.5-6.2 9.8a1 1 0 0 1-1.6 0C7.6 17 3 12.7 3 8.5a7 7 0 0 1 14 0"/><circle cx="10" cy="8.5" r="2.5"/></g><rect x="426" y="358" width="60" height="8" rx="4" fill="#172b4d"/><rect x="426" y="372" width="42" height="6" rx="3" fill="#c1c7d0"/><circle cx="502" cy="346" r="11" fill="#ffab00"/><path d="M502 341v6l3 2" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
<g filter="url(#main-sh)" transform="translate(328 238)"><path d="M30 2c8 6 17 8 27 8v24c0 20-14 30-27 35C17 64 3 54 3 34V10c10 0 19-2 27-8z" fill="url(#main-teal)"/><path d="M19 34l8 8 14-15" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g fill="#79e2f2"><path d="M60 230v12M54 236h12" stroke="#79e2f2" stroke-width="3" stroke-linecap="round"/><path d="M500 220v10M495 225h10" stroke="#4c9aff" stroke-width="3" stroke-linecap="round"/></g>
<circle cx="110" cy="190" r="4" fill="#4c9aff"/><circle cx="470" cy="270" r="3" fill="#79e2f2"/><circle cx="300" cy="440" r="3" fill="#4c9aff"/>
</svg>`,
})
export class WelcomeArt {}

@Component({
  selector: 'app-submitted-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<svg viewBox="0 0 520 620" width="100%" role="img" aria-label="A submitted verification file with a green tick, carried off in an envelope" style="display: block">
<defs>
<linearGradient id="submitted-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f2ff"/><stop offset="1" stop-color="#f5f9ff"/></linearGradient>
<linearGradient id="submitted-ok" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#57d9a3"/><stop offset="1" stop-color="#00875a"/></linearGradient>
<linearGradient id="submitted-bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c9aff"/><stop offset="1" stop-color="#0052cc"/></linearGradient>
<pattern id="submitted-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#0065ff" opacity="0.14"/></pattern>
<filter id="submitted-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#091e42" flood-opacity="0.18"/></filter>
</defs>
<rect width="520" height="620" fill="url(#submitted-bg)"/><rect width="520" height="620" fill="url(#submitted-dots)"/>
<circle cx="260" cy="300" r="190" fill="#ffffff" opacity="0.7"/>
<circle cx="260" cy="300" r="140" fill="none" stroke="#b3d4ff" stroke-dasharray="3 9"/>
<ellipse cx="260" cy="520" rx="170" ry="22" fill="#deebff"/>
<path d="M60 150 C140 100 200 130 240 170" fill="none" stroke="#4c9aff" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity="0.7"/>
<g filter="url(#submitted-sh)" transform="rotate(-6 210 320)"><rect x="140" y="190" width="170" height="220" rx="16" fill="#deebff"/></g>
<g filter="url(#submitted-sh)">
<rect x="170" y="170" width="190" height="250" rx="18" fill="#ffffff"/>
<rect x="194" y="196" width="72" height="10" rx="5" fill="#172b4d"/>
<rect x="194" y="214" width="110" height="7" rx="3.5" fill="#c1c7d0"/>
<g><rect x="194" y="244" width="142" height="30" rx="9" fill="#f4f8ff"/><circle cx="211" cy="259" r="8" fill="#36b37e"/><path d="M207 259l3 3 5-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="226" y="255" width="70" height="7" rx="3.5" fill="#a5adba"/></g>
<g><rect x="194" y="282" width="142" height="30" rx="9" fill="#f4f8ff"/><circle cx="211" cy="297" r="8" fill="#36b37e"/><path d="M207 297l3 3 5-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="226" y="293" width="84" height="7" rx="3.5" fill="#a5adba"/></g>
<g><rect x="194" y="320" width="142" height="30" rx="9" fill="#f4f8ff"/><circle cx="211" cy="335" r="8" fill="#36b37e"/><path d="M207 335l3 3 5-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="226" y="331" width="60" height="7" rx="3.5" fill="#a5adba"/></g>
<rect x="194" y="368" width="80" height="26" rx="13" fill="url(#submitted-bl)"/>
</g>
<g class="anim-bob" filter="url(#submitted-sh)"><circle cx="352" cy="190" r="48" fill="url(#submitted-ok)"/><path d="M330 190l15 15 28-30" stroke="#ffffff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g transform="translate(40 108) rotate(-14)"><g class="anim-bob" filter="url(#submitted-sh)"><rect width="96" height="64" rx="10" fill="#ffffff"/><path d="M0 10 48 40 96 10" fill="none" stroke="#4c9aff" stroke-width="4" stroke-linejoin="round"/><path d="M-30 74h40M-44 90h56" stroke="#4c9aff" stroke-width="4" stroke-linecap="round" opacity="0.5"/></g></g>
<path class="anim-twinkle" d="M420 300v18M411 309h18" stroke="#ffab00" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M110 420v14M103 427h14" stroke="#0065ff" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M440 110v12M434 116h12" stroke="#6554c0" stroke-width="4" stroke-linecap="round"/>
<rect x="400" y="410" width="12" height="12" rx="3" fill="#36b37e" transform="rotate(24 406 416)"/>
<rect x="96" y="290" width="10" height="10" rx="2" fill="#ff7452" transform="rotate(-18 101 295)"/>
<circle cx="150" cy="500" r="5" fill="#ffab00"/><circle cx="390" cy="500" r="4" fill="#4c9aff"/>
</svg>`,
})
export class SubmittedArt {}

@Component({
  selector: 'app-expired-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<svg viewBox="0 0 520 620" width="100%" role="img" aria-label="An hourglass that has run out beside a broken link and a locked envelope" style="display: block">
<defs>
<linearGradient id="expired-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4e0"/><stop offset="1" stop-color="#fffaf2"/></linearGradient>
<linearGradient id="expired-am" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc400"/><stop offset="1" stop-color="#ff8b00"/></linearGradient>
<pattern id="expired-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#ff8b00" opacity="0.16"/></pattern>
<filter id="expired-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#5a3800" flood-opacity="0.16"/></filter>
</defs>
<rect width="520" height="620" fill="url(#expired-bg)"/><rect width="520" height="620" fill="url(#expired-dots)"/>
<circle cx="260" cy="300" r="190" fill="#ffffff" opacity="0.7"/>
<ellipse cx="260" cy="522" rx="170" ry="22" fill="#ffe7b8"/>
<g filter="url(#expired-sh)">
<rect x="186" y="150" width="148" height="18" rx="9" fill="#172b4d"/>
<rect x="186" y="432" width="148" height="18" rx="9" fill="#172b4d"/>
<rect x="198" y="166" width="8" height="268" rx="4" fill="#253858"/><rect x="314" y="166" width="8" height="268" rx="4" fill="#253858"/>
<path d="M214 168h92c0 64-34 96-46 132 12 36 46 68 46 132h-92c0-64 34-96 46-132-12-36-46-68-46-132z" fill="#ffffff" stroke="#c1c7d0" stroke-width="3"/>
<path d="M226 432h68c-6-40-22-58-34-74-12 16-28 34-34 74z" fill="url(#expired-am)"/>
<path d="M258 300v54" stroke="#ffab00" stroke-width="3" stroke-dasharray="3 6" stroke-linecap="round"/>
</g>
<g filter="url(#expired-sh)" transform="translate(340 250)"><circle cx="46" cy="46" r="46" fill="#ffffff"/><g fill="none" stroke="#a5adba" stroke-width="7" stroke-linecap="round"><path d="M38 62h-6a16 16 0 0 1 0-32h6"/><path d="M56 30h6a16 16 0 0 1 0 32h-6"/></g><g stroke="#de350b" stroke-width="3.5" stroke-linecap="round"><path d="M44 34l-4-8M50 34l4-8M44 58l-4 8M50 58l4 8"/></g></g>
<g transform="translate(64 214)"><g class="anim-sway" filter="url(#expired-sh)"><path d="M40 0v26" stroke="#c1c7d0" stroke-width="3"/><rect x="0" y="26" width="80" height="56" rx="10" fill="#ffffff"/><path d="M0 36 40 60 80 36" fill="none" stroke="#ffab00" stroke-width="4" stroke-linejoin="round"/><circle cx="64" cy="74" r="14" fill="#172b4d"/><rect x="58" y="72" width="12" height="9" rx="2" fill="#ffc400"/><path d="M60 72v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#ffc400" stroke-width="2"/></g></g>
<path class="anim-twinkle" d="M420 140v16M412 148h16" stroke="#ff8b00" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M96 120v12M90 126h12" stroke="#0065ff" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M430 450v12M424 456h12" stroke="#ffab00" stroke-width="4" stroke-linecap="round"/>
<circle cx="120" cy="460" r="5" fill="#ffab00"/><circle cx="400" cy="200" r="4" fill="#4c9aff"/>
</svg>`,
})
export class ExpiredArt {}

@Component({
  selector: 'app-invalid-link-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<svg viewBox="0 0 520 620" width="100%" role="img" aria-label="A key with a broken bit next to a locked shield, the link can't open your form" style="display: block">
<defs>
<linearGradient id="invalidlink-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffece6"/><stop offset="1" stop-color="#fff8f5"/></linearGradient>
<linearGradient id="invalidlink-sh1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c9aff"/><stop offset="1" stop-color="#0747a6"/></linearGradient>
<linearGradient id="invalidlink-key" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc400"/><stop offset="1" stop-color="#ff991f"/></linearGradient>
<pattern id="invalidlink-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#de350b" opacity="0.14"/></pattern>
<filter id="invalidlink-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#5a1400" flood-opacity="0.15"/></filter>
</defs>
<rect width="520" height="620" fill="url(#invalidlink-bg)"/><rect width="520" height="620" fill="url(#invalidlink-dots)"/>
<circle cx="260" cy="300" r="190" fill="#ffffff" opacity="0.75"/>
<circle cx="260" cy="300" r="140" fill="none" stroke="#ffbdad" stroke-dasharray="3 9"/>
<ellipse cx="260" cy="522" rx="170" ry="22" fill="#ffd5cc"/>
<g filter="url(#invalidlink-sh)">
<path d="M260 150c34 24 70 34 110 34v104c0 88-60 132-110 152-50-20-110-64-110-152V184c40 0 76-10 110-34z" fill="url(#invalidlink-sh1)"/>
<path d="M260 182c24 16 50 24 80 25v81c0 64-42 98-80 114-38-16-80-50-80-114v-81c30-1 56-9 80-25z" fill="#ffffff" opacity="0.12"/>
<rect x="222" y="282" width="76" height="62" rx="12" fill="#ffffff"/>
<path d="M236 282v-20a24 24 0 0 1 48 0v20" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
<circle cx="260" cy="308" r="9" fill="#172b4d"/><rect x="256" y="312" width="8" height="18" rx="4" fill="#172b4d"/>
</g>
<g transform="translate(70 360) rotate(-22)"><g class="anim-bob" filter="url(#invalidlink-sh)">
<circle cx="34" cy="34" r="30" fill="url(#invalidlink-key)"/><circle cx="34" cy="34" r="11" fill="#fff3f0"/>
<rect x="60" y="26" width="88" height="16" rx="6" fill="url(#invalidlink-key)"/>
<rect x="112" y="42" width="12" height="16" rx="3" fill="url(#invalidlink-key)"/>
<rect x="132" y="42" width="10" height="10" rx="3" fill="url(#invalidlink-key)"/>
</g></g>
<g transform="translate(226 432) rotate(18)"><rect x="0" y="0" width="18" height="12" rx="3" fill="#ff991f"/></g>
<path d="M214 430l8-10M236 438l12 4" stroke="#de350b" stroke-width="3.5" stroke-linecap="round"/>
<g transform="translate(372 150)"><g class="anim-bob-slow" filter="url(#invalidlink-sh)"><circle cx="34" cy="34" r="34" fill="#ffffff"/><circle cx="34" cy="34" r="22" fill="#de350b"/><path d="M26 26l16 16M42 26 26 42" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></g></g>
<path class="anim-twinkle" d="M100 160v16M92 168h16" stroke="#0065ff" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M430 420v14M423 427h14" stroke="#ff991f" stroke-width="4" stroke-linecap="round"/>
<path class="anim-twinkle [animation-delay:1.4s]" d="M420 300v10M415 305h10" stroke="#de350b" stroke-width="3" stroke-linecap="round"/>
<circle cx="140" cy="250" r="5" fill="#ffab00"/><circle cx="400" cy="500" r="4" fill="#4c9aff"/>
</svg>`,
})
export class InvalidLinkArt {}

@Component({
  selector: 'app-not-found-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `<svg viewBox="0 0 520 620" width="100%" role="img" aria-label="A signpost with a question mark, a misplaced form and a magnifying glass" style="display: block">
<defs>
<linearGradient id="notfound-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eeff"/><stop offset="1" stop-color="#f5f9ff"/></linearGradient>
<pattern id="notfound-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#0065ff" opacity="0.14"/></pattern>
<filter id="notfound-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#091e42" flood-opacity="0.16"/></filter>
</defs>
<rect width="520" height="620" fill="url(#notfound-bg)"/><rect width="520" height="620" fill="url(#notfound-dots)"/>
<text x="260" y="262" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="210" fill="#ffffff" opacity="0.85" letter-spacing="-10">404</text>
<ellipse cx="260" cy="520" rx="200" ry="28" fill="#cfe1ff"/>
<path d="M-20 590 C 80 560 120 530 170 522" fill="none" stroke="#0065ff" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round" opacity="0.45"/>
<rect x="248" y="190" width="24" height="332" rx="6" fill="#172b4d"/>
<rect x="238" y="508" width="44" height="16" rx="5" fill="#0b1d3a"/>
<g class="anim-bob"><circle cx="260" cy="158" r="30" fill="#ffab00"/><text x="260" y="171" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="34" fill="#172b4d">?</text></g>
<g filter="url(#notfound-sh)"><path d="M272 214H414l26 24-26 24H272Z" fill="#0065ff"/><text x="290" y="245" font-family="Inter, sans-serif" font-weight="700" font-size="18" fill="#ffffff">Identity</text><path d="M396 238h18m-7-7 7 7-7 7" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g filter="url(#notfound-sh)"><path d="M248 284H110l-26 24 26 24H248Z" fill="#172b4d"/><text x="132" y="315" font-family="Inter, sans-serif" font-weight="700" font-size="18" fill="#ffffff">Education</text></g>
<g filter="url(#notfound-sh)"><path d="M272 354H402l26 24-26 24H272Z" fill="#ffffff" stroke="#172b4d" stroke-width="3"/><text x="290" y="385" font-family="Inter, sans-serif" font-weight="700" font-size="18" fill="#172b4d">Address</text></g>
<g transform="rotate(-12 116 470)"><g class="anim-sway" filter="url(#notfound-sh)"><rect x="66" y="420" width="104" height="122" rx="10" fill="#ffffff" stroke="#172b4d" stroke-width="3"/><rect x="96" y="410" width="44" height="18" rx="5" fill="#172b4d"/><rect x="84" y="446" width="56" height="8" rx="4" fill="#b3d4ff"/><rect x="84" y="464" width="68" height="8" rx="4" fill="#dfe1e6"/><rect x="84" y="482" width="48" height="8" rx="4" fill="#dfe1e6"/><text x="138" y="530" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="22" fill="#de350b">?</text></g></g>
<g class="anim-bob" filter="url(#notfound-sh)"><circle cx="414" cy="468" r="34" fill="#ffffff" stroke="#172b4d" stroke-width="8"/><circle cx="414" cy="468" r="22" fill="#deebff"/><path d="M437 494l34 34" stroke="#172b4d" stroke-width="14" stroke-linecap="round"/><path d="M402 458a14 14 0 0 1 14-6" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/></g>
<path class="anim-twinkle" d="M78 61v18M69 70h18" stroke="#0065ff" stroke-width="4" stroke-linecap="round"/><path class="anim-twinkle [animation-delay:1.4s]" d="M462 89v14M455 96h14" stroke="#ffab00" stroke-width="4" stroke-linecap="round"/><path class="anim-twinkle [animation-delay:1.4s]" d="M452 300v12M446 306h12" stroke="#0065ff" stroke-width="4" stroke-linecap="round"/><path class="anim-twinkle" d="M60 324v12M54 330h12" stroke="#ffab00" stroke-width="4" stroke-linecap="round"/>
</svg>`,
})
export class NotFoundArt {}
