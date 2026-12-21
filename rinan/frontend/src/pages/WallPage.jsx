import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient.js';
import { plantById } from '../lib/plants.js';
import { buildCloud } from '../lib/wordCloud.js';
import '../styles/unified.css';
import { StoryModal } from '../components/StoryModal.jsx';
import { WordCloud } from '../components/WordCloud.jsx';
import { JoinCard } from '../components/JoinCard.jsx';
import { MessageTicker } from '../components/MessageTicker.jsx';
import { BackgroundMusic } from '../components/BackgroundMusic.jsx';
import { PlantSearch } from '../components/PlantSearch.jsx';
import { computeWallLayout } from '../lib/wallLayout.js';
import { linkedPlantingId } from '../lib/plantingLink.js';

const WALL_LIMIT = 300;
const POLL_MS = 10000; // 即時通道之外的保底同步：漏接的新植株、後台下架的植株都靠這個對齊
const FRESH_MS = 15000; // 剛落地那則留言的詞在天空亮多久
const COLUMNS = 'id, plant_type, display_name, message, created_at';

function byCreatedAt(a, b) {
  if (a.created_at === b.created_at) return a.id < b.id ? -1 : 1;
  return a.created_at < b.created_at ? -1 : 1;
}

export function WallPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('view');
  const view = ['forest','bug','projection'].includes(requested) ? requested : 'wall';
  const display = view === 'wall' || view === 'projection';
  const frame = useRef(null);
  const wallRef = useRef(null);
  const topRef = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('wall-active');
    function preventPull(event) {
      if (!event.target.closest('.plant-search__panel, .story-card, input, select, textarea') && event.cancelable) event.preventDefault();
    }
    document.addEventListener('touchmove', preventPull, { passive: false, capture: true });
    return () => {
      document.removeEventListener('touchmove', preventPull, true);
      root.classList.remove('wall-active');
    };
  }, []);
  const [revision, retryLocate] = useState(0);
  function switchMode(mode) {
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (mode) next.set('view', mode);
      else next.delete('view');
      return next;
    });
  }
  const requestedPlantId = linkedPlantingId(searchParams);
  const cardRef = useRef(null);
  const rowsRef = useRef([]);
  const prevIdsRef = useRef(null);
  const locateRequestRef = useRef(0);

  const [rows, setRows] = useState(null); // null：第一次讀取還沒回來

  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [freshIds, setFreshIds] = useState(() => new Set());
  const [launching, setLaunching] = useState(false);
  const [offline, setOffline] = useState(false);
  const [storyEntry, setStoryEntry] = useState(null);
  const [locatedEntry, setLocatedEntry] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let inflight = false;
    const receivedAt = new Map();

    async function refresh() {
      if (inflight || document.visibilityState === 'hidden') return;
      inflight = true;
      const startedAt = Date.now();
      const list = await supabase
          .from('plantings')
          .select(COLUMNS)
          .eq('status', 'approved')
          .order('created_at', { ascending: false }).order('id', { ascending: false })
          .limit(WALL_LIMIT);
      if (!list.error) {
        // Fetch older approved rows too, without changing the original wall limit.
        for (let start = WALL_LIMIT; list.data.length === start; start += WALL_LIMIT) {
          const page = await supabase.from('plantings').select(COLUMNS).eq('status', 'approved')
            .order('created_at', { ascending: false }).order('id', { ascending: false })
            .range(start, start + WALL_LIMIT - 1);
          if (page.error || cancelled) { inflight = false; if (!cancelled) setOffline(true); return; }
          list.data.push(...page.data);
        }
        list.data = Array.from(new Map(list.data.map(row => [row.id, row])).values());
      }
      inflight = false;
      if (cancelled) return;
      if (list.error) {
        setOffline(true);
        return;
      }
      setOffline(false);
      const ids = new Set(list.data.map((r) => r.id));
      // 這次查詢送出之後才從即時通道進來的植株，查詢結果本來就看不到，先留著別拿掉
      setRows((prev) =>
        [...list.data, ...(prev ?? []).filter((r) => !ids.has(r.id) && (receivedAt.get(r.id) ?? 0) > startedAt)].sort(
          byCreatedAt
        )
      );

    }

    function accept(row) {
      if (!row?.id || row.status !== 'approved') return;
      if (rowsRef.current.some((r) => r.id === row.id)) return;
      receivedAt.set(row.id, Date.now());
      const picked = {
        id: row.id,
        plant_type: row.plant_type,
        display_name: row.display_name,
        message: row.message,
        created_at: row.created_at,
      };
      setRows((prev) => (prev && !prev.some((r) => r.id === row.id) ? [...prev, picked].sort(byCreatedAt) : prev));

    }

    refresh();
    const interval = setInterval(refresh, POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', refresh);

    const channel = supabase
      .channel('wall-plantings')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'plantings' }, (payload) => accept(payload.new))
      // 後台把下架的植株恢復時是 UPDATE；下架本身看不到（匿名身分讀不到下架的資料），交給定時同步拿掉
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'plantings' }, (payload) => accept(payload.new))
      .subscribe();

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', refresh);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!rows && !locatedEntry) return;
    const visibleRows = rows ?? [];
    // 搜尋到較早的紀錄時暫時帶回花園，不改動總數、文字雲或新種植動畫。
    const gardenRows = locatedEntry && !visibleRows.some((row) => row.id === locatedEntry.id)
      ? [...visibleRows, locatedEntry] : visibleRows;
    rowsRef.current = gardenRows;
    const ids = new Set(visibleRows.map(r => r.id));
    const added = prevIdsRef.current ? [...ids].filter(id => !prevIdsRef.current.has(id)) : [];
    if (rows) prevIdsRef.current = ids;
    if (!added.length) return;
    setLaunching(true);
    setFreshIds(new Set(added));
    const timer = setTimeout(() => setLaunching(false), 1600);
    const expire = setTimeout(() => setFreshIds(current => current.has(added[0]) ? new Set() : current), FRESH_MS);
    timers.current.forEach(clearTimeout); timers.current = [timer,expire];
  }, [rows, locatedEntry]);
  // 較早的搜尋結果不在最新 300 株裡，也要遵守後台下架及更名的同步。
  useEffect(() => {
    const id = locatedEntry?.id;
    if (!id) return undefined;
    let cancelled = false;
    let inflight = false;
    const timer = setInterval(async () => {
      if (inflight || document.visibilityState === 'hidden') return;
      inflight = true;
      try {
        const { data, error } = await supabase.from('plantings').select(COLUMNS)
          .eq('id', id).eq('status', 'approved').maybeSingle();
        if (cancelled || error) return;
        if (!data) {
          setLocatedEntry((current) => current?.id === id ? null : current);
          setStoryEntry((current) => current?.id === id ? null : current);
          setLocationError('這株植物目前未公開，請搜尋其他紀錄。');
        } else {
          setLocatedEntry((current) => current?.id === id &&
            (current.display_name !== data.display_name || current.message !== data.message || current.plant_type !== data.plant_type)
            ? data : current);
        }
      } catch {
        // 暫時離線時保留目前定位，下次同步再確認公開狀態。
      } finally {
        inflight = false;
      }
    }, POLL_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, [locatedEntry?.id]);

  const locatePlant = useCallback(async (entry, enter = false) => {
    const request = ++locateRequestRef.current;
    setLocating(true);
    setLocationError('');
    try {
      const result = await supabase.from('plantings').select(COLUMNS)
        .eq('id', entry.id).eq('status', 'approved').maybeSingle();
      if (request !== locateRequestRef.current) return false;
      if (result.error) throw result.error;
      if (!result.data) {
        setLocationError('這株植物目前未公開，請搜尋其他紀錄。');
        return false;
      }

      setStoryEntry(null);
      setLocatedEntry(result.data);
      retryLocate(n => n + 1);
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.set('plant', result.data.id);
        if (enter && !['projection','bug'].includes(next.get('view'))) next.set('view','forest');
        return next;
      }, { replace: true });
      return true;
    } catch {
      if (request === locateRequestRef.current) setLocationError('暫時無法定位，請再試一次。');
      return false;
    } finally {
      if (request === locateRequestRef.current) setLocating(false);
    }
  }, [setSearchParams]);

  useEffect(() => {
    if (!requestedPlantId && locatedEntry) setLocatedEntry(null);
    if (requestedPlantId && requestedPlantId !== locatedEntry?.id) locatePlant({ id: requestedPlantId });
  }, [requestedPlantId, locatedEntry?.id, locatePlant]);

  function clearLocation() {
    locateRequestRef.current += 1;
    setLocatedEntry(null);
    setLocating(false);
    setLocationError('');
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('plant');
      return next;
    }, { replace: true });
  }

  const sendLayout = useCallback(() => {
    const root=wallRef.current,stage=frame.current?.getBoundingClientRect();
    if(!root||!stage?.width||!stage.height)return;
    const getBox=(el)=>{
      if(!el||getComputedStyle(el).visibility==='hidden')return null;
      const r=el.getBoundingClientRect();
      return r.width&&r.height?{left:r.left-stage.left,top:r.top-stage.top,right:r.right-stage.left,bottom:r.bottom-stage.top}:null;
    };
    const topBar=getBox(topRef.current),details=getBox(root.querySelector('.plant-search__details'));
    const join=getBox(cardRef.current),ticker=getBox(root.querySelector('.ticker'));
    const panelOpen=Boolean(root.querySelector('.plant-search__panel, .story-card'));
    const style=getComputedStyle(root);
    const safe=side=>Math.max(0,parseFloat(style.getPropertyValue('--wall-safe-'+side))||0);
    const safeBottom=safe('bottom'),safeLeft=safe('left'),safeRight=safe('right');
    const layout=computeWallLayout({width:stage.width,height:stage.height,topBar,details,join,ticker,interactive:view==='bug'||view==='forest',panelOpen,safeBottom,safeLeft,safeRight});
    root.style.setProperty('--wall-top-height', Math.ceil(topBar?.bottom??0)+'px');
    root.style.setProperty('--wall-visible-height', Math.floor(window.visualViewport?.height??stage.height)+'px');
    frame.current?.contentWindow?.postMessage({type:'rinan-wall-layout',layout},window.location.origin);
  },[view]);
  useEffect(()=>{
    const root=wallRef.current;
    if(!root)return;
    let raf=0;
    const queue=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(sendLayout)};
    const observer=new ResizeObserver(queue);
    const observe=()=>{[topRef.current,root.querySelector('.plant-search__details'),cardRef.current,root.querySelector('.ticker')].filter(Boolean).forEach(el=>observer.observe(el));queue()};
    observe();
    const mutation=new MutationObserver(observe);
    mutation.observe(root,{childList:true,subtree:true});
    window.addEventListener('resize',queue);
    window.visualViewport?.addEventListener('resize',queue);
    return ()=>{observer.disconnect();mutation.disconnect();cancelAnimationFrame(raf);window.removeEventListener('resize',queue);window.visualViewport?.removeEventListener('resize',queue)};
  },[sendLayout]);

  const sendForest = useCallback(() => {
    sendLayout();
    if (!rows || !frame.current) return;
    const approved = locatedEntry && !rows.some(r => r.id === locatedEntry.id) ? [...rows,locatedEntry].sort(byCreatedAt) : rows;
    // Send normalized QR centre to the 3D iframe, including the mobile tap card.
    const imageBox = cardRef.current?.querySelector('.join-card__qr')?.getBoundingClientRect();
    const box = imageBox?.width ? imageBox : cardRef.current?.getBoundingClientRect();
    const stage = frame.current.getBoundingClientRect();
    const joinOrigin = box?.width && stage.width && stage.height ? {
      x: (box.left + box.width / 2 - stage.left) / stage.width,
      y: (box.top + box.height / 2 - stage.top) / stage.height,
    } : null;
    frame.current.contentWindow?.postMessage({
      type: 'rinan-wall', rows: approved, focus: locatedEntry?.id ?? null, revision, view, offline,
      arrivalIds: [...freshIds], joinOrigin
    }, window.location.origin);
  }, [rows, locatedEntry, revision, view, offline, freshIds, sendLayout]);
  useEffect(sendForest, [sendForest]);
  useEffect(() => {
    window.addEventListener('resize', sendForest);
    return () => window.removeEventListener('resize', sendForest);
  }, [sendForest]);
  useEffect(() => {
    function receive(event) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'forest-release' && locatedEntry?.id === event.data.id) clearLocation();
      if (event.data?.type === 'forest-ready') sendForest();
      if (event.data?.type === 'forest-story' && locatedEntry) setStoryEntry(locatedEntry);
      if (event.data?.type === 'forest-track') {
        const row = rowsRef.current.find(item => item.id === event.data.id);
        if (row) locatePlant(row,true);
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [sendForest,locatePlant]);
  const landed = rows ?? [];
  const cloudWords = useMemo(() => (rows ? buildCloud(landed, { freshIds, limit: 30 }) : []), [rows, landed, freshIds]);
  const tickerEntries = useMemo(() => landed.slice(-31).reverse(), [landed]);
  const shownTotal = rows?.length ?? null;

  return (
    <div ref={wallRef} className={'wall unified view-' + view}>
      <iframe ref={frame} title="日南林間漫遊" src="/forest/index.html?v=responsive5" allowFullScreen
        onLoad={sendForest} style={{position:'absolute',inset:0,width:'100%',height:'100%',border:0}} />
      <div className="wall__hud">
        <div ref={topRef} className="wall__top">
        <header className="wall__header">
          <span className="wall__eyebrow">TO AND FROM｜往返．日南稻站</span>
          <h1><span className="wall__title-en">Grounded in Rinan</span><span>日南生根</span></h1>
          <p>
            {shownTotal === null ? (
              offline ? '暫時無法讀取植栽' : '同步植栽中…'
            ) : (
              <>
                遊客植栽 {landed.length}　原生生態 {landed.length}
              </>
            )}
            {offline && <span className="wall__offline">連線不穩，重新連線中</span>}
          </p>
        </header>
        <PlantSearch view={view} onView={switchMode} rows={rows ?? []} selectedEntry={locatedEntry} locating={locating}
          locationError={locationError} onLocate={row => locatePlant(row,true)} onClear={clearLocation} onReadStory={setStoryEntry} />
        <BackgroundMusic />
        </div>
        {view === 'wall' && <WordCloud words={cloudWords} />}
        {(display || view === 'bug') && <JoinCard ref={cardRef} highlight={launching} />}
        {display && <MessageTicker entries={tickerEntries} />}
      </div>

      <StoryModal
        plant={storyEntry ? plantById(storyEntry.plant_type) : null}
        displayName={storyEntry?.display_name?.trim() || '日南的一位朋友'}
        onClose={() => setStoryEntry(null)}
      />
    </div>
  );
}
