/**
 * 開場時間軸（數值取自參考站：500ms 顯示 Logo、2500ms 淡出、3200ms 移除、再 500ms 後進場）。
 * 用行內腳本在 <body> 一開頭執行，第一次繪製前就決定要不要顯示載入畫面，避免閃一下。
 * 狀態全部放在 <html> 的 class 上：
 *   kd-js        有 JS（隱藏中的進場元素只在有 JS 時才隱藏，關掉 JS 也看得到內容）
 *   kd-intro     這次載入首頁要播進場動畫（header 延後出現）
 *   kd-loading   載入畫面顯示中（鎖住捲動）
 *   kd-load-show / kd-load-hide  載入 Logo 進場／淡出
 *   kd-after     進場動畫開始（= 參考站的 afterLoading）
 * 只有首頁（不含搜尋／分類篩選）會播；同一個分頁（sessionStorage）只播一次載入畫面。
 */
const code = `(function(){
var d=document.documentElement,c=d.classList;c.add('kd-js');
if(c.contains('kd-after'))return;
var home=location.pathname==='/'&&!location.search;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!home||reduce){c.add('kd-after');return;}
c.add('kd-intro');
var seen=true;try{seen=sessionStorage.getItem('kd_loading')==='ok';sessionStorage.setItem('kd_loading','ok');}catch(e){}
function after(){setTimeout(function(){c.add('kd-after')},500);}
if(seen){after();return;}
c.add('kd-loading');
setTimeout(function(){c.add('kd-load-show')},500);
setTimeout(function(){c.add('kd-load-hide')},2500);
setTimeout(function(){c.remove('kd-loading');c.add('kd-load-done');after();},3200);
})();`;

export default function IntroScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
