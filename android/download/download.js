'use strict';
(() => {
  const button = document.getElementById('apk');
  const status = document.getElementById('status');
  const retry = document.getElementById('retry');
  const install = document.getElementById('install');
  const match = location.hash.match(/^#apk=([a-zA-Z0-9_-]{43})$/);
  if (location.hash) try { history.replaceState(null, '', location.pathname); } catch {}
  if (!match) {
    status.textContent = 'Scannt bitte den QR-Code auf der Android-Karte oder tippt im PDF auf den Code.';
    return;
  }
  if (!window.crypto?.subtle) {
    status.textContent = 'Bitte öffnet die Karte mit einem aktuellen Chrome-Browser.';
    return;
  }
  // The QR contains a private fragment. Only a yes/no flag is kept on the download page.
  try {
    if (window.lotusNight && !localStorage.getItem('lotus:androidWelcome')) {
      const cover = document.getElementById('giftCover');
      cover.className = 'nightView openGift';
      cover.innerHTML = window.lotusNight()+'<div class="winterTitle"><span>Frohe </span>Weihnachten</div>';
      localStorage.setItem('lotus:androidWelcome', '1');
    }
  } catch { /* No storage required to install. */ }
  async function prepare() {
    retry.hidden = true;
    status.textContent = 'Die persönliche App wird vorbereitet …';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const keyBytes = Uint8Array.from(atob(match[1].replace(/-/g,'+').replace(/_/g,'/')), x => x.charCodeAt(0));
      const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
      const response = await fetch('/android/lotus.bin', {
        cache: 'no-store', credentials: 'omit', signal: controller.signal, referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw Error();
      const sealed = new Uint8Array(await response.arrayBuffer());
      const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.slice(0,12)}, key, sealed.slice(12));
      const apk = new Blob([plain], {type:'application/vnd.android.package-archive'});
      const size = (apk.size / 1000000).toLocaleString('de-AT', {maximumFractionDigits: 1});
      button.href = URL.createObjectURL(apk);
      status.textContent = 'Euer Geschenk ist bereit. Die App ist ' + size + ' MB groß und enthält alle Reisetage.';
      install.hidden = button.hidden = false;
      button.addEventListener('click', () => {
        status.textContent = 'Öffnet nach dem Download die Datei Lotus.apk. Ihr findet sie unter „Downloads“.';
        button.lastChild.textContent = 'Erneut herunterladen';
      }, {once:true});
    } catch {
      status.textContent = 'Die Datei konnte nicht geöffnet werden. Prüft eure Verbindung oder scannt die Karte erneut.';
      retry.hidden = false;
    } finally { clearTimeout(timeout); }
  }
  retry.addEventListener('click', prepare);
  prepare();
})();
