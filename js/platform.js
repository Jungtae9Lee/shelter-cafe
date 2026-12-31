// 기기 의존 기능을 한곳에 모은다. Capacitor/WebView로 감쌀 때 이 파일만 바꾸면 된다.
// 비동기 저장소(Capacitor Preferences 등)는 ready()에서 값을 메모리에 올려 두고 get/set을 동기로 제공한다.
(function (root) {
  'use strict';
  root.Platform = {
    storage: {
      ready: async () => {},
      get: (k) => localStorage.getItem(k),
      set: (k, v) => localStorage.setItem(k, v),
    },
    async savePng(blob, name) {
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },
    vibrate: (ms) => { if (navigator.vibrate) navigator.vibrate(ms); },
  };
})(globalThis);
