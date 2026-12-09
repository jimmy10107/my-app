import { useEffect } from 'react';
import { analyticsConfig, safePlayPage, startPlayAnalytics, trackPlay } from '../lib/playAnalytics.js';
import './play-analytics.css';

export function PlayAnalyticsNotice({ ready, connecting }) {
  const ga = Boolean(analyticsConfig.ga);
  const meta = Boolean(analyticsConfig.meta);
  const providers = ga && meta ? 'Google Analytics 與 Meta 像素' : ga ? 'Google Analytics' : meta ? 'Meta 像素' : 'Google Analytics 與 Meta 像素';
  const enabled = ga || meta;
  const safe = !connecting && Boolean(safePlayPage(window.location.href, document.referrer));
  useEffect(() => {
    if (!enabled || !safe) return;
    startPlayAnalytics();
    if (ready) trackPlay('line_ready');
  }, [enabled, safe, ready]);
  return (
    <p className="play-analytics" aria-label="流量統計與隱私說明">
      本頁{enabled ? '使用' : '預計使用'} {providers} 統計瀏覽{meta || !enabled ? '、互動與廣告成效' : '與互動'}。分析事件不包含你在稻站輸入的暱稱、留言或 LINE 登入資訊。分析工具可能使用 Cookie 與裝置資訊。
      {!enabled && ' 目前尚未啟用。'}
    </p>
  );
}
