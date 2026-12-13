"use client";
import { useEffect } from "react";

/**
 * 捲動進場（取代參考站的 ScrollReveal 3.3.6，數值照抄：距離 20px、0.8s linear、只播一次）。
 * 觸發條件也照 ScrollReveal：元素有 20% 的高度進入畫面才播（viewFactor 0.2）。
 * 很高的元素（例如商品很多的列表）20% 可能比一個螢幕還高，這時改成「進入畫面的高度超過螢幕 20%」就播。
 * 標記方式：<div data-reveal="top|bottom|left|right" style={{"--d":"200ms"}}>
 */
export default function RevealObserver() {
  useEffect(() => {
    const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const h = e.boundingClientRect.height || 1;
        const seen = e.intersectionRect.height;
        if (seen >= h * 0.2 || seen >= window.innerHeight * 0.2) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }
    }, { threshold: thresholds });
    const scan = () => document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-watch])").forEach((el) => {
      el.dataset.watch = "";
      io.observe(el);
    });
    scan();
    // 首頁主視覺要延伸到 header 底下，需要知道 header 的實際高度（有沒有公告列、手機搜尋列都會變）
    const header = document.querySelector<HTMLElement>(".kd-header");
    const ro = new ResizeObserver(() => {
      if (header) document.documentElement.style.setProperty("--kd-header-h", `${header.offsetHeight}px`);
    });
    if (header) ro.observe(header);
    // 換頁、排序、篩選後新出現的元素也要觀察
    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); ro.disconnect(); };
  }, []);
  return null;
}
