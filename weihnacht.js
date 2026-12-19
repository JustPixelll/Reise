/* A miniature night on the bay. All movement is finite and decorative. */
(() => {
  'use strict';
  function night() {
    const stars=[[41,30],[57,66],[84,36],[136,40],[197,27],[243,66],[283,37],[345,78],[372,115],[354,39],[300,99],[24,124],[86,169],[194,182],[278,167],[320,152],[331,180],[401,154],[592,138],[552,168],[599,87],[416,57],[251,193],[132,159],[25,78],[124,23],[295,52]];
    const glints=[[77,52,1.05],[311,42,.65],[367,87,1.35],[170,173,.7],[553,129,1.15],[233,38,.44],[327,163,.52],[37,115,.46]];
    function lantern(x,y,size,red){
      return `<g transform="translate(${x} ${y}) scale(${size})"><g class="winterLamp ${red?'':'secondLamp'}">
        <path d="M0 -200V-31M0 30V60" stroke="#f8c56d" stroke-width="1.7"/>
        <ellipse rx="87" ry="87" fill="url(#lotusHalo)" opacity=".55"/>
        <path fill="${red?'url(#lotusRed)':'url(#lotusAmber)'}" d="M-12 -32C-43 -17 -41 16 -12 32L12 32C41 16 43 -17 12 -32Z"/>
        <g fill="none" stroke="#913625" stroke-width="1.2" opacity=".65">
          <path d="M-10 -32Q-35 1 -10 32M-5 -32Q-13 0 -5 32M5 -32Q13 0 5 32M10 -32Q35 1 10 32"/>
        </g><path fill="#f3a43e" stroke="#ffc96b" d="M-13 -36H13V-31H-13ZM-13 31H13V36H-13ZM0 55L-5 75H5Z"/>
        <circle cy="47" r="3.3" fill="#ffdb78"/><path d="M0 -10L2 -2 9 0 2 2 0 10 -2 2 -9 0 -2 -2Z" fill="#fff3ac"/>
      </g></g>`;
    }
    return `<svg viewBox="0 0 640 326" width="640" height="326" class="lotusNight" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="lotusSky" x2="0" y2="1">
        <stop stop-color="#072b35"/><stop offset=".54" stop-color="#13505a"/><stop offset=".8" stop-color="#3d8882"/><stop offset="1" stop-color="#f9b36b"/>
      </linearGradient>
      <linearGradient id="lotusBay" x2="0" y2="1"><stop stop-color="#559988"/><stop offset=".42" stop-color="#196e70"/><stop offset="1" stop-color="#0b414c"/></linearGradient>
      <radialGradient id="lotusHalo"><stop stop-color="#ffdc8c" stop-opacity=".98"/><stop offset=".5" stop-color="#f5c46b" stop-opacity=".18"/><stop offset="1" stop-color="#ffde88" stop-opacity="0"/></radialGradient>
      <radialGradient id="lotusRed"><stop stop-color="#ffda67"/><stop offset=".59" stop-color="#fa763a"/><stop offset="1" stop-color="#c53924"/></radialGradient>
      <radialGradient id="lotusAmber"><stop stop-color="#ffffc2"/><stop offset=".55" stop-color="#ffd46c"/><stop offset="1" stop-color="#ec7a35"/></radialGradient>
      <linearGradient id="lotusSail" x2=".8" y2=".47"><stop stop-color="#b13520"/><stop offset="1" stop-color="#ff8446"/></linearGradient>
      <linearGradient id="lotusMoon" x2="0" y2="1"><stop stop-color="#fffcdc"/><stop offset="1" stop-color="#ffcf83"/></linearGradient>
      <linearGradient id="lotusShooting"><stop stop-color="#ffecb3" stop-opacity="0"/><stop offset="1" stop-color="#fff8d5"/></linearGradient>
    </defs>
    <path fill="url(#lotusSky)" d="M0 0H640V248H0Z"/>
    <g fill="#ffedbf">
      ${stars.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${.8+i%4*.28}" opacity="${.43+i%5*.1}"/>`).join('')}
      ${glints.map(([x,y,s],i)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="winterGlint" style="animation-delay:${80+i*120}ms" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10"/></g>`).join('')}
    </g>
    <g class="winterComet" opacity="0"><path fill="url(#lotusShooting)" d="M0 0L114 31L115 35Z"/><circle fill="#fff8e4" cx="115" cy="33" r="3"/></g>
    <g class="winterMoon"><circle cx="488" cy="181" r="136" fill="url(#lotusHalo)"/><circle cx="488" cy="181" r="47" fill="url(#lotusMoon)"/></g>
    <g fill="#ffdd9b" opacity=".47"><path d="M473 196l102 -2 -52 3zM368 177l95 2 -19 2zM493 188l69 -2 -41 3z"/></g>
    <path fill="#457e78" d="M0 226L90 205 125 218 151 204 165 205 178 189 191 185 209 185 221 196 240 193 251 202 262 202 286 218 321 210 331 199 342 197 352 199 363 207 378 211 391 223 431 216 445 220 473 212 501 220 538 204 590 212 640 190V240H0Z"/>
    <path fill="#235c60" d="M0 235V175L29 168 42 177 53 198 65 200 71 183 94 174 105 165 127 167 141 184 154 209 161 206 174 221 192 226 240 226 258 214 270 212 283 203 295 208 310 224 347 230 370 229 430 237Z"/>
    <path fill="#1e5557" d="M338 238L363 227 378 207 396 202 402 193 420 185 431 186 449 206 453 212 481 229 496 224 547 180 560 182 574 171 588 176 604 191 640 169V242Z"/>
    <path fill="url(#lotusBay)" d="M0 236H640V326H0Z"/>
    <g class="winterLight" fill="#ffde8a">
      <path d="M423 238H559L488 240Z M459 243H509L477 245Z M468 249H531L501 251Z M445 253H497L476 256Z M479 258H520L501 260Z M451 264H510L478 266Z M468 270H542L503 272Z M459 276H499L486 279Z M433 283H486L462 285Z M472 289H529L493 291Z M441 295H502L467 297Z M492 302H558L531 304Z M450 310H505L470 312Z"/>
    </g>
    <path fill="#0c353b" d="M0 128L18 144 28 167 33 175 43 171 57 178 61 197 72 201 78 216 86 209 93 184 106 182 111 188 123 203 129 222 148 228 154 232 172 232 186 239 138 245 92 244 71 251 0 254ZM640 118L622 124 613 144 609 161 595 164 586 184 581 208 572 202 565 196 556 199 550 211 546 221 529 228 527 236 516 239 551 240 573 245 640 245Z"/>
    <path fill="#31716a" d="M43 171L55 187 56 203 48 195ZM106 182L120 211 107 203 97 215ZM610 162L590 214 613 191ZM555 201L551 228 535 228Z"/>
    <path fill="#0b393f" opacity=".7" d="M0 253L128 245 70 258 113 261 0 267ZM640 245L549 243 604 249 573 252 640 254Z"/>
    <path stroke="#bce6ce" opacity=".58" stroke-width="1.8" stroke-linecap="round" d="M22 284h61m18 -17h83m-105 32h43m-72 12h88m94 -58h89m-117 51h44m51 9h52m-43 -24h16m261 -10h42m14 21h50m-70 13h56m-43 -54h44m-480 -14h89"/>
    <g transform="translate(85 49) scale(.86)"><g class="winterSampan">
      <path fill="#0d3641" opacity=".65" d="M264 275L470 275 435 283 348 283 380 287 320 288Z"/>
      <path d="M286 255Q390 272 465 249L446 272Q399 279 306 273Z" fill="#092934"/>
      <path d="M302 259Q382 271 456 254M325 270H438" fill="none" stroke="#e59c4c" stroke-width="2.5"/>
      <path fill="#103038" d="M341 260V242H404L421 258Z"/>
      <path stroke="#ffca63" stroke-width="7" stroke-dasharray="9 3" d="M347 251H404"/>
      <path d="M363 152V252M417 185V254" stroke="#112f34" stroke-width="3"/>
      <path fill="url(#lotusSail)" stroke="#ff9951" stroke-width="1.7" d="M361 155Q324 178 316 229Q339 241 361 240ZM414 189Q383 207 376 234L414 242Z"/>
      <path d="M361 169L344 173M361 183L332 187M361 197L325 200M361 211L320 215M361 226L317 226M414 201L395 205M414 214H386M414 228L380 225" fill="none" stroke="#963623" stroke-width="2"/>
      <path fill="#ed6339" d="M362 153L341 149 363 145Z"/>
    </g>
    </g>
    ${lantern(402,54,.68,false)}${lantern(467,52,.93,true)}${lantern(514,26,.42,false)}
    </svg>`;
  }
  window.lotusNight = night;
})();
