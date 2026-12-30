/* 一開始的語言：網址的 ?lang= 優先，沒有的話用使用者系統 (瀏覽器) 的語言，都不支援就用英文。
   一開始的山脈只看使用者系統的語言，和頁面的語言分開 (對照表在 settings.js 的 HOME) */
(function () {
  var codes = ['zh-TW', 'en', 'ja', 'ko', 'zh-CN', 'de', 'fr', 'es', 'it', 'id'];
  function match(tag) {
    tag = String(tag || '').toLowerCase().replace(/_/g, '-');
    var main = tag.split('-')[0];
    if (main === 'zh') return /-hans/.test(tag) ? 'zh-CN' : /-(hant|tw|hk|mo)/.test(tag) ? 'zh-TW' : 'zh-CN';
    if (main === 'in') return 'id';
    for (var i = 0; i < codes.length; i++) if (codes[i] === main) return codes[i];
    return '';
  }
  var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language], system = '';
  for (var i = 0; !system && i < list.length; i++) system = match(list[i]);
  var query = /[?&]lang=([^&#]*)/.exec(location.search);
  window.SYSTEM_LANG = system || 'en';
  document.documentElement.className = 'js';
  document.documentElement.lang = match(query && query[1]) || match(location.hash.slice(1)) || window.SYSTEM_LANG;
})();
