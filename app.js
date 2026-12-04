import {photoMarkup,characterMarkup,validDisplayCrop} from './photo-media.js?v=e3aef8e82266fb81';
import {initialLayout} from './layout.js';
const app=document.getElementById('app');let archive=null,galleryOrder=null;const editing=false,shotActions=()=>'',editedLayout=p=>initialLayout(p);
let homeCategory = 'daily';
let galleryPicks = null;
let hoverThumbnails = {};
let stopIdleHover = () => {};
const landingThumbnailPicks = new Map();
function selectedThumbnail(personId,category){
  const key=personId+':'+category;
  if(!landingThumbnailPicks.has(key)){
    const options=hoverThumbnails[personId]?.[category]||[];
    landingThumbnailPicks.set(key,options.length?options[Math.floor(Math.random()*options.length)]:null);
  }
  return landingThumbnailPicks.get(key);
}
const gallerySettings = {randomOrder:false, randomOutfit:false};
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const imageUrl = f => './assets/' + f.split('/').map(encodeURIComponent).join('/');
const displayName = p => p.name.replace(' / nii',' / nii');
const photo = image => image.hoverOriginal ? imageUrl(image.hoverOriginal.file) : null;
const plural = (n) => String(n).padStart(2,'0');
const wordmarkImage = '<img src="./brand/type-romi.png?v=0864d4f0914df125" alt="type romi" width="1097" height="254">';
const projectDescription = '실제 인물의 스타일을 수집하고, 학습된 AI를 활용해 규격화된 캐릭터 ‘로미 ROMI’의 형태로 재생성한다. 동일한 조형적 기준 안에서 각 인물의 개성이 어떻게 보존 혹은 생략되는지 살펴보고, 재현된 이미지에 대한 당사자의 반응과 감상을 인터뷰를 통해 기록한다. 이를 통해 실제 인물과 캐릭터화된 자아 사이의 관계를 탐구한다.';
function setupWordmark() {
  const wordmark = app.querySelector('.home-wordmark');
  const trigger = wordmark.querySelector('summary');
  wordmark.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')wordmark.open=true});
  wordmark.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')wordmark.open=false});
  trigger.addEventListener('click',event=>{if(event.pointerType==='mouse')event.preventDefault()});
  app.querySelector('.gallery-wrap').addEventListener('pointerdown',event=>{
    if(!wordmark.contains(event.target))wordmark.open=false;
  });
  wordmark.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&wordmark.open){
      wordmark.open=false;
      trigger.focus();
    }
  });
}
function setupIdleHover(gallery) {
  const idleDelay = 10000;
  const flipDelay = 1650;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const options = {capture:true,passive:true,signal:listeners.signal};
  const cards = [...gallery.querySelectorAll('.tile.has-original')].map(tile=>({
    tile,
    original:tile.querySelector('.landing-original'),
  }));
  let timer;
  let flipped;

  function flipRandomCard() {
    const visible = cards.filter(({tile,original})=>{
      if(tile===flipped||tile.matches(':hover, :focus-visible')||!original.complete||!original.naturalWidth) return false;
      const rect=tile.getBoundingClientRect();
      return rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth;
    });
    flipped?.classList.remove('is-idle-hovered');
    flipped=visible[Math.floor(Math.random()*visible.length)]?.tile;
    flipped?.classList.add('is-idle-hovered');
    timer=setTimeout(flipRandomCard,flipDelay);
  }

  function stop() {
    clearTimeout(timer);
    flipped?.classList.remove('is-idle-hovered');
    flipped=undefined;
  }

  function reset() {
    stop();
    if(!document.hidden&&!reducedMotion.matches) timer=setTimeout(flipRandomCard,idleDelay);
  }

  for(const event of ['pointermove','pointerdown','pointerup','wheel','scroll','keydown','resize','focus','pageshow']){
    window.addEventListener(event,reset,options);
  }
  window.addEventListener('blur',stop,{signal:listeners.signal});
  window.addEventListener('pagehide',stop,{signal:listeners.signal});
  document.addEventListener('visibilitychange',reset,{signal:listeners.signal});
  reducedMotion.addEventListener('change',reset,{signal:listeners.signal});
  reset();
  return ()=>{
    listeners.abort();
    stop();
  };
}
const homeTabs = [
  {id:'daily',category:'daily',label:'일상 코디'},
  {id:'favorite',category:'favorite',label:'가장 마음에 드는 코디'},
];
function card(p, image, index, tab) {
  const originals=editedLayout(p)[tab.category+':original'];const matched=originals.includes(image.hoverOriginal?.file)?image.hoverOriginal.file:originals[0];
  const photoPrivate=p.permissions?.photo==='denied';
  const cutout=!photoPrivate?selectedThumbnail(p.id,tab.category):null;
  const src = cutout?'./thumbnails/'+encodeURIComponent(cutout.file):!photoPrivate&&matched?imageUrl(matched):null;
  const character=`<img src="${imageUrl(image.file)}" alt="${escapeHtml(p.name)} 로미 캐릭터 ${index+1}" loading="lazy">`;
  const original=cutout
    ? `<img class="landing-original landing-cutout" src="${src}" alt="${escapeHtml(p.name)} 원본 사진 누끼" loading="lazy" width="${cutout.width}" height="${cutout.height}">`
    : `<img class="landing-original" src="${src}" alt="${escapeHtml(p.name)} 원본 사진" loading="lazy">`;
  const back=photoPrivate
    ? '<div class="tile-face tile-back tile-back-private"><span>비공개</span></div>'
    : src?`<div class="tile-face tile-back">${original}</div>`:'';
  const tileState=photoPrivate?'photo-private':src?'has-original':'no-original';
  const destination=`#/person/${p.id}/outfit/${index+1}`;
  return `<a data-person="${p.id}" class="tile ${tileState}" href="${destination}" aria-label="${escapeHtml(p.name)} 상세 페이지, ${index+1}번째 이미지${photoPrivate?", 원본 사진 비공개":""}"><div class="tile-inner"><div class="tile-face tile-front">${character}</div>${back}</div></a>`;
}
function home() {
  stopIdleHover();
  const categories=homeTabs;
  const selectedTab=categories.find(tab=>tab.id===homeCategory);
  if(!galleryOrder){
    galleryOrder=[...archive.people].sort((a,b)=>Number(a.id)-Number(b.id));
    if(gallerySettings.randomOrder)for(let i=galleryOrder.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [galleryOrder[i],galleryOrder[j]]=[galleryOrder[j],galleryOrder[i]];
    }
    galleryPicks=new Map(galleryOrder.map(p=>[p.id,Object.fromEntries(categories.map(category=>{
      const slots=editedLayout(p);const choices=p.images.map((image,i)=>({image,i})).filter(item=>slots[category.id+':generated'].includes((item.image.detailImage||item.image).file)).sort((a,b)=>slots[category.id+':generated'].indexOf((a.image.detailImage||a.image).file)-slots[category.id+':generated'].indexOf((b.image.detailImage||b.image).file));
      return [category.id,choices.length?(gallerySettings.randomOutfit?choices[Math.floor(Math.random()*choices.length)]:choices[0]):null];
    }))]));
  }
  const tiles=galleryOrder.map(p=>{
      const picked=galleryPicks.get(p.id)[selectedTab.category];
      return picked?card(p,picked.image,picked.i,selectedTab):`<div class="tile tile-unavailable" data-person="${p.id}" aria-label="${escapeHtml(p.name)}: 이 분류의 코디 없음"></div>`;
    }).join('');
  app.innerHTML=`<div class="gallery-wrap"><header class="site-masthead">
    <details class="home-wordmark">
      <summary aria-label="Type ROMI 프로젝트 설명"><h1 class="site-wordmark">${wordmarkImage}</h1></summary>
      <div class="project-description"><p>${projectDescription}</p></div>
    </details>
    <div class="home-tabs" role="tablist" aria-label="코디 분류">${categories.map((category,index)=>`<button id="home-tab-${category.id}" type="button" role="tab" aria-selected="${homeCategory===category.id}" aria-controls="home-gallery" tabindex="${homeCategory===category.id?0:-1}" data-category="${category.id}" aria-label="${category.label}"><img class="category-number" src="./brand/category-${index+1}${homeCategory===category.id?'-selected':''}.png?v=521990e8d84d8c44" alt=""><img class="category-number category-number-hover" src="./brand/category-${index+1}-hover.png?v=521990e8d84d8c44" alt=""></button>`).join('')}</div>
  </header><div id="home-gallery" class="gallery" role="tabpanel" aria-labelledby="home-tab-${homeCategory}">${tiles}</div></div>`;
  setupWordmark();
  stopIdleHover=setupIdleHover(app.querySelector('#home-gallery'));
  const selectCategory=category=>{homeCategory=category;home();document.getElementById(`home-tab-${category}`).focus()};
  document.querySelectorAll('.home-tabs button').forEach((button,index)=>{
    button.addEventListener('click',()=>selectCategory(button.dataset.category));
    button.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?categories.length-1:(index+(event.key==='ArrowRight'?1:-1)+categories.length)%categories.length;
      selectCategory(categories[next].id);
    });
  });
  document.title='Type ROMI';
}
function detail(id) {
  const idx = archive.people.findIndex(p=>p.id===id);
  if(idx<0){home();return}
  stopIdleHover();
  const p=archive.people[idx];
  const allImages=[...p.images.flatMap(image=>[image,image.detailImage].filter(Boolean)),...(p.extraPoses||[]),...(p.originalPhotos||[])];
  const byFile=new Map(allImages.map(image=>[image.file,image]));
  const baseFiles=new Set([...p.images.map(image=>(image.detailImage||image).file),...(p.extraPoses||[]).filter(image=>image.detailFraming==='base').map(image=>image.file)]);
  const renderShots=(files,original=false,key='')=>files.map(file=>byFile.get(file)).filter(Boolean).map((image,i)=>{
    const base=baseFiles.has(image.file)||image.detailAlignment;
    const shotClass=original?'is-original':base?'is-base':'';
    const width=original||base?'100%':Math.round((image.width||1254)*.42)+'px';
    const photoSize=original?(validDisplayCrop(image)||image):null;
    const photoRatio=photoSize?.width>photoSize?.height && photoSize.height>0
      ? ';--original-frame-ratio:'+photoSize.width+'/'+photoSize.height : '';
    const alt=image.referenceLabel||p.name+' '+(original?'원본 사진':'로미 이미지 '+(i+1));
    const loading=i<2?'eager':'lazy';
    return `<figure ${editing?`draggable="true" data-file="${escapeHtml(image.file)}" data-bucket="${key}"`:""} class="editorial-shot ${shotClass}" style="width:${width}${photoRatio}">${(original?photoMarkup:characterMarkup)(image,alt,loading)}${shotActions(image.file,key)}</figure>`;
  }).join('');
  const originalNotice=p.permissions?.photo==='denied'?'<div class="original-permission-note"><p>비공개</p></div>':'';
  const lookColumns=[{id:'daily',label:'일상 코디'},{id:'favorite',label:'가장 마음에 드는 코디'}].map(category=>{
    const slots=editedLayout(p);
    const originalKey=category.id+':original';
    const originals=slots[originalKey].filter(file=>!byFile.get(file)?.referenceLabel);
    const references=slots[originalKey].filter(file=>byFile.get(file)?.referenceLabel);
    const generated=slots[category.id+':generated'];
    const requests=p.photoRequests?.[category.id]||[];
    const requestCopy=requests.length?`<div class="photo-requests" aria-label="${category.label} 사진 요청사항">${requests.flatMap(note=>String(note).split(/\n\s*\n/).map(paragraph=>`<p>${escapeHtml(paragraph)}</p>`)).join('')}</div>`:'';
    const referencePhotos=references.length&&!originalNotice
      ? `<div class="editorial originals-editorial reference-photos">${renderShots(references,true,originalKey)}</div>` : '';
    return `<section class="look-column" aria-label="${category.label}"><div class="look-images"><div class="look-originals" aria-label="${category.label} 원본 사진"><div class="editorial originals-editorial" ${editing&&!originalNotice?`data-drop="${category.id}:original"`:""}>${originalNotice||renderShots(originals,true,category.id+':original')}${editing&&!originalNotice?'<div class="drop-hint">원본 사진</div>':''}</div>${requestCopy}${referencePhotos}</div><div class="look-generated" aria-label="${category.label} 생성 이미지"><div class="editorial generated-editorial" ${editing?`data-drop="${category.id}:generated"`:""}>${renderShots(generated,false,category.id+':generated')}${editing?'<div class="drop-hint">생성 이미지</div>':''}</div></div></div></section>`;
  }).join('');
  const interviewStyle={
    '03':{pull:{after:8,text:'저는 오히려 그 안경이 제 이미지에 더 잘 맞는다고 생각해요.'}}
  }[p.id];
  const interviewStatus=p.permissions?.interview;
  const interviewNotice=interviewStatus==='declined'?'인터뷰 미진행':interviewStatus==='pending'?'인터뷰 참여 여부 확인 중':'인터뷰 준비 중';
  const interview=p.interviewHidden?'':p.interview && interviewStatus!=='declined'
    ? `<div class="interview-article"><div class="interview-questions">${p.interview.items.map((item,i)=>`<section class="interview-qa"><h4>${escapeHtml(item.question)}</h4>${item.answer.map(paragraph=>`<p>${escapeHtml(paragraph)}</p>`).join('')}</section>${interviewStyle?.pull.after===i?`<blockquote class="interview-pull">“${escapeHtml(interviewStyle.pull.text)}”</blockquote>`:''}`).join('')}</div></div>`
    : `<p class="interview-status-note">${interviewNotice}</p>`;
  app.innerHTML=`<article class="detail detail-simultaneous"><div class="detail-nav"><a class="back-link" href="#/" aria-label="전체 보기">←</a><a class="site-masthead site-wordmark" href="#/" aria-label="type romi 홈으로" title="Mathigon by Xiaoyuan Gao / notyourtypefoundry">${wordmarkImage}</a><h1>${escapeHtml(displayName(p))}</h1></div><div class="detail-board">${lookColumns}<aside class="interview-sidebar" aria-label="${escapeHtml(p.name)} 인터뷰"><div class="interview-sticky"><div class="interview-copy">${interview}</div></div></aside></div></article>`;
  document.title='Type ROMI';
}

function route(){if(!archive)return;const hash=decodeURIComponent(location.hash||'#/');document.body.classList.toggle('is-home',!hash.startsWith('#/person/'));if(hash.startsWith('#/person/'))detail(hash.split('/')[2]);else home();window.scrollTo({top:0,behavior:'instant'});}
Promise.all([fetch('./gallery.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}),fetch('./landing-thumbnails.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()})]).then(([data,thumbnails])=>{archive=data.archive;hoverThumbnails=thumbnails.hoverPeople||{};route();window.addEventListener('hashchange',route);}).catch(()=>{app.innerHTML='<p style="padding:48px 24px">이미지 목록을 불러오지 못했습니다. 잠시 후 다시 방문해 주세요.</p>';});
