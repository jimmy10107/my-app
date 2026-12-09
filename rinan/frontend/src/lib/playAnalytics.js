// Only the public Play route may load analytics. Never pass a profile, message,
// LINE token, planting UUID, arbitrary URL, or arbitrary error to an SDK.
import { PLANTS } from './plants.js';
const plantIds = new Set(PLANTS.map(p => p.id));
const GA_EVENTS = Object.freeze({
  play_view: 'RinanPlayView', line_login_click: 'RinanLineLoginClick',
  line_ready: 'RinanLineReady', plant_select: 'RinanPlantSelect',
  plant_story_view: 'RinanPlantStoryView', plant_submit: 'RinanPlantSubmit',
  plant_success: 'RinanPlantSuccess', plant_error: 'RinanPlantError',
  share_intent: 'RinanShareIntent', share_sheet_complete: 'RinanShareSheetComplete',
  wall_open: 'RinanWallOpen', plant_again: 'RinanPlantAgain'
});
const campaignKeys = new Set(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']);
const campaignValue = /^[a-zA-Z0-9_-]{1,80}$/;
const STORAGE = 'rinan-play-analytics-v1';
const env = import.meta.env ?? {};
export const analyticsConfig = Object.freeze({
  ga: /^G-[A-Z0-9]{4,20}$/.test(env.VITE_GA4_MEASUREMENT_ID ?? '') ? env.VITE_GA4_MEASUREMENT_ID : '',
  meta: /^\d{8,25}$/.test(env.VITE_META_PIXEL_ID ?? '') ? env.VITE_META_PIXEL_ID : ''
});
export function safePlayPage(href, referrer = '') {
  try {
    const url = new URL(href);
    if (url.pathname !== '/' || url.hash !== '#/play' || url.username || url.password) return null;
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const clean = new URL(url.origin + '/');
    let hasFbclid = false;
    for (const [key, value] of url.searchParams) {
      if (key === 'fbclid' && /^[a-zA-Z0-9_.-]{1,300}$/.test(value)) { hasFbclid = true; continue; }
      if (!campaignKeys.has(key) || !campaignValue.test(value)) return null;
      clean.searchParams.set(key, value);
    }
    clean.hash = '/play';
    // Reject a referrer with possible authentication credentials or private search terms.
    let ref = '';
    if (referrer) {
      const source = new URL(referrer);
      if (source.search || source.hash || source.username || source.password) return null;
      if (source.protocol === 'http:' || source.protocol === 'https:') ref = source.origin + '/';
    }
    return { page_location: clean.href, page_referrer: ref, hasFbclid };
  } catch { return null; }
}
export function eventPayload(name, plantType) {
  if (!Object.hasOwn(GA_EVENTS, name)) return null;
  return { surface: 'grounded_play', ...(plantIds.has(plantType) ? { plant_type: plantType } : {}) };
}
export function readConsent(storage) {
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE) ?? 'null');
    return { decided: saved?.decided === true, ga: saved?.ga === true, meta: saved?.meta === true };
  } catch { return { decided:false, ga:false, meta:false }; }
}
export function createPlayAnalytics(w, d, config = analyticsConfig) {
  const ids = {ga: config.ga || '', meta: config.meta || ''};
  let consent = {decided:false, ga:false, meta:false};
  let gaLoaded = false, metaLoaded = false, gaView = false, metaView = false;
  let gaReadySent = false, metaReadySent = false, routeListener = false, reloading = false;
  const allowed = () => safePlayPage(w.location.href, d.referrer);
  function script(src) {
    const node = d.createElement('script');
    node.async = true;
    node.src = src;
    node.referrerPolicy = 'no-referrer';
    d.head.appendChild(node);
  }
  function disable() {
    if (gaLoaded) {
      w['ga-disable-' + ids.ga] = true;
      w.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    }
    if (metaLoaded) w.fbq('consent','revoke');
  }
  function routeChanged() {
    if (allowed()) return;
    disable();
    // SDKs must not survive into Wall, Kiosk or Admin, or a private planting link.
    if (!reloading && (gaLoaded || metaLoaded) && /^#\/(wall|kiosk|admin)(?:[/?]|$)/.test(w.location.hash)) { reloading = true; w.location.reload(); }
  }
  function start(next) {
    consent = {decided:next.decided === true, ga:next.ga === true, meta:next.meta === true};
    try { w.sessionStorage.setItem(STORAGE, JSON.stringify(consent)); } catch {}
    const page = allowed();
    if (!page || !consent.decided) { disable(); return; }
    if (!routeListener) { w.addEventListener('hashchange', routeChanged); routeListener = true; }
    // When only GA consent is given, do not expose Meta click IDs to Google.
    const gaAllowed = ids.ga && consent.ga && (!page.hasFbclid || consent.meta);
    if (gaAllowed) {
      if (!gaLoaded && !w.gtag) {
        w.dataLayer = w.dataLayer || [];
        w.gtag = function(){ w.dataLayer.push(arguments); };
        w.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        w['ga-disable-' + ids.ga] = false;
        w.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        w.gtag('js', new Date());
        w.gtag('config',ids.ga,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:page.page_location,page_referrer:page.page_referrer});
        gaLoaded = true;
        script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ids.ga));
      }
      if (gaLoaded) {
        w['ga-disable-' + ids.ga] = false;
        w.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        if (!gaView) {
          gaView = true;
          w.gtag('event','page_view',{send_to:ids.ga,page_location:page.page_location,page_referrer:page.page_referrer,page_title:'種下日南｜Grounded in Rinan',surface:'grounded_play'});
          w.gtag('event','play_view',{send_to:ids.ga,surface:'grounded_play',page_location:page.page_location});
        }
      }
    } else if (gaLoaded) {
      w['ga-disable-' + ids.ga] = true;
      w.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    }
    if (ids.meta && consent.meta) {
      if (!metaLoaded && !w.fbq) {
        const fbq = function(){ fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
        fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
        w.fbq = fbq; w._fbq = fbq;
        fbq('consent','grant');
        fbq('set','autoConfig',false,ids.meta);
        fbq('init',ids.meta);
        metaLoaded = true;
        script('https://connect.facebook.net/en_US/fbevents.js');
      }
      if (metaLoaded) {
        w.fbq('consent','grant');
        if (!metaView) {
          metaView = true;
          w.fbq('trackSingle',ids.meta,'PageView');
          w.fbq('trackSingleCustom',ids.meta,GA_EVENTS.play_view,{surface:'grounded_play'});
        }
      }
    } else if (metaLoaded) w.fbq('consent','revoke');
  }
  function track(name, plantType) {
    const page = allowed(), data = eventPayload(name, plantType);
    if (!page || !data || !consent.decided || name === 'play_view') return;
    if (gaLoaded && consent.ga && (!page.hasFbclid || consent.meta) && (name !== 'line_ready' || !gaReadySent)) {
      if (name === 'line_ready') gaReadySent = true;
      w.gtag('event',name,{...data,send_to:ids.ga,page_location:page.page_location,page_referrer:page.page_referrer});
    }
    if (metaLoaded && consent.meta && (name !== 'line_ready' || !metaReadySent)) {
      if (name === 'line_ready') metaReadySent = true;
      w.fbq('trackSingleCustom',ids.meta,GA_EVENTS[name],data);
    }
  }
  return { start, track, disable, routeChanged };
}
let instance;
function current() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  return instance ??= createPlayAnalytics(window, document);
}
export function applyPlayConsent(consent) { try { current()?.start(consent); } catch { /* tracking never blocks planting */ } }
export function trackPlay(name, plantType) { try { current()?.track(name, plantType); } catch { /* tracking never blocks planting */ } }

// HashRouter pushState/replaceState may not emit hashchange. Observe React Router too.
export function handleAnalyticsRouteChange() { try { instance?.routeChanged(); } catch {} }
