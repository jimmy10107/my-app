import { useEffect, useState } from 'react';
import { analyticsConfig, safePlayPage, readConsent, applyPlayConsent, trackPlay } from '../lib/playAnalytics.js';
import './play-analytics.css';

export function PlayAnalyticsConsent({ ready, connecting }) {
  const [consent, setConsent] = useState(() => {
    try { return readConsent(window.sessionStorage); } catch { return readConsent(null); }
  });
  const [ga, setGa] = useState(consent.ga);
  const [meta, setMeta] = useState(consent.meta);
  const [open, setOpen] = useState(!consent.decided);
  const safe = !connecting && Boolean(safePlayPage(window.location.href, document.referrer));
  const enabled = Boolean(analyticsConfig.ga || analyticsConfig.meta);
  useEffect(() => {
    if (!enabled || !safe) return;
    applyPlayConsent(consent);
    if (ready) trackPlay('line_ready');
  }, [enabled, safe, consent, ready]);
  if (!enabled || !safe) return null;
  function save(next) {
    setConsent(next);
    setGa(next.ga); setMeta(next.meta); setOpen(false);
    applyPlayConsent(next);
    if (ready) trackPlay('line_ready');
  }
  return (
    <section className="play-analytics" aria-label="流量統計與隱私設定">
      <button type="button" className="play-analytics__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        流量統計與隱私設定 {open ? '−' : '＋'}
      </button>
      {open && <div className="play-analytics__panel">
        <p>我們想了解有多少人來到日南、選了哪種植物、完成種植與分享，以改善展覽體驗。以下為選用功能，不同意也能正常種植。</p>
        {analyticsConfig.ga && <label><input type="checkbox" checked={ga} onChange={e => setGa(e.target.checked)} />同意 Google Analytics 網站使用統計</label>}
        {analyticsConfig.meta && <label><input type="checkbox" checked={meta} onChange={e => setMeta(e.target.checked)} />我已滿 18 歲，並同意 Meta 廣告成效衡量</label>}
        <p>分析工具會使用裝置、瀏覽與 Cookie 等資訊；不會傳送你在稻站輸入的暱稱、留言、LINE 帳號或登入憑證。你可隨時變更選擇；未成年者請勿勾選 Meta。</p>
        <div className="play-analytics__actions">
          <button type="button" onClick={() => save({decided:true,ga:false,meta:false})}>全部不同意</button>
          <button type="button" onClick={() => save({decided:true,ga:Boolean(analyticsConfig.ga && ga),meta:Boolean(analyticsConfig.meta && meta)})}>儲存選擇</button>
        </div>
      </div>}
    </section>
  );
}
