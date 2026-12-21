import { useEffect, useRef, useId } from 'react';
import { PlantCloseupViewer } from './PlantCloseupViewer.jsx';
import { PlantShareButton } from './PlantShareButton.jsx';

export function StoryModal({ plant, displayName, onClose, onAnalytics }) {
  const viewerRef = useRef(null), cardRef = useRef(null), closeRef = useRef(null);
  const titleId = useId();
  const onCloseRef=useRef(onClose);onCloseRef.current=onClose;
  useEffect(()=>{
    if(!plant)return;
    const previous=document.activeElement;
    const oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    closeRef.current?.focus({preventScroll:true});
    function keydown(event){
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onCloseRef.current();return}
      if(event.key!=='Tab')return;
      const focusable=[...cardRef.current.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
      if(!focusable.length)return;
      if(event.shiftKey&&document.activeElement===focusable[0]){event.preventDefault();focusable.at(-1).focus()}
      else if(!event.shiftKey&&document.activeElement===focusable.at(-1)){event.preventDefault();focusable[0].focus()}
    }
    document.addEventListener('keydown',keydown,true);
    return ()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',keydown,true);if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true})};
  },[plant?.id]);
  if (!plant) return null;
  const planterName = displayName?.trim();
  return (
    <div className="story-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={cardRef} className="story-card" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button ref={closeRef} type="button" className="story-close" onClick={onClose} aria-label="關閉">
          ✕
        </button>
        <PlantCloseupViewer key={plant.id} plantId={plant.id} ref={viewerRef} />
        <div className="story-head">
          <div>
            <div className="story-role">{plant.role}</div>
            <div className="story-name" id={titleId}>{planterName ? `${planterName}的${plant.name}` : plant.name}</div>
            <div className="story-meaning">象徵｜{plant.meaning}</div>
          </div>
        </div>
        {planterName && <PlantShareButton key={`${plant.id}:${planterName}`} plant={plant} displayName={planterName} onAnalytics={onAnalytics}
          capturePlant={() => viewerRef.current?.captureFrame()} />}
        <div className="story-body">{plant.desc}</div>
      </div>
    </div>
  );
}
