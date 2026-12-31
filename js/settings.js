/* PeakName 介紹網頁的設定：商店連結、圖片、每種語言一開始的山脈
   改完存檔、重新整理網頁就看得到。如果整頁變成英文、山脈也不見了，通常是這裡少了一個逗號或引號 */

/* ───────── 商店連結 ─────────
   App 上架後，把網址填進引號裡，頁面就會出現下載按鈕。
   兩個都空白時，會顯示「即將在 Google Play 和 App Store 推出」。
   例如 android: 'https://play.google.com/store/apps/details?id=…'，ios: 'https://apps.apple.com/app/id…' */
var STORE = {
  android: '',
  ios: ''
};

/* ───────── 三張手機畫面 ─────────
   把圖放進 images 資料夾，再把這裡的檔名改掉就好，png、jpg、webp 都可以。
   建議用直式的手機截圖 (例如 1080 x 2340)，比例差很多時，上下或左右會被裁掉一點。
   default：沒有另外設定的語言都用這一組。
   想讓某種語言用自己的圖，就照 'zh-TW' 的樣子加一組，例如
     'ja': { ar: 'images/ar-ja.png', map: 'images/map-ja.png' },
   少寫的那張會自動用 default 的。語言代碼：zh-TW、en、ja、ko、zh-CN、de、fr、es、it、id */
var IMAGES = {
  'default': { ar: 'images/ar-en.webp', map: 'images/map-en.webp', view: 'images/view-en.webp' },
  'zh-TW': { ar: 'images/ar-zh.webp', map: 'images/map-zh.webp', view: 'images/view-zh.webp' },
  'zh-CN': { ar: 'images/ar-zh.webp', map: 'images/map-zh.webp', view: 'images/view-zh.webp' }
};

/* ───────── AR 圖下方的說明 ─────────
   現在的 AR 圖是用別人的照片合成的，要保留「示意畫面」的說明和作者。
   換成另一張照片合成的圖時，改成那張照片的資料；
   換成自己實際拍到的 AR 畫面時，整段改成 var AR_PHOTO = null; 說明就會消失 */
var AR_PHOTO = {
  name: '3920 Zermatt, Switzerland - panoramio (75)',
  page: 'https://commons.wikimedia.org/wiki/File:3920_Zermatt,_Switzerland_-_panoramio_(75).jpg',
  author: 'Jie Yang',
  license: 'CC BY 3.0',
  licensePage: 'https://creativecommons.org/licenses/by/3.0/'
};

/* ───────── 一開始的山脈 ─────────
   左邊是使用者系統的語言，右邊是 js/places 裡的檔名。按鈕也照這個順序排列。
   之後在頁面上換語言，山脈不會跟著換 */
var HOME = {
  'en': 'usa',
  'de': 'switzerland',
  'fr': 'france',
  'es': 'spain',
  'it': 'italy',
  'ja': 'japan',
  'ko': 'korea',
  'zh-TW': 'taiwan',
  'zh-CN': 'china',
  'id': 'indonesia'
};
