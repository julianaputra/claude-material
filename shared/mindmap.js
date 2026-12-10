// Mesin Peta Belajar: lapisan desain dan perilaku yang dipakai semua sertifikasi (cca-f/, ccao-f/, ...).
// Halaman sertifikasi cukup memuat, berurutan:
//   peta.js                 konten peta: window.PETA (lihat README.md di root repo, bagian "Menambah konten")
//   topik.js   (opsional)   materi lengkap per topik: window.TOPIK, hasil scripts/build-topics.mjs
//   ../shared/mindmap.js    file ini
// Jangan menaruh teks khusus satu ujian di sini; semua teks seperti itu masuk ke peta.js.
{
const P=window.PETA;
if(!P){document.body.insertAdjacentHTML('afterbegin','<p style="padding:2rem">peta.js tidak ditemukan atau gagal dimuat.</p>');throw new Error('window.PETA tidak ada')}
const B=P.branches,PATH=P.path&&P.path.length?P.path:null,EX=P.searchExamples||[];
const ALL=[];
B.forEach(b=>b.L.forEach((l,i)=>{l.id=b.id+'-'+i;l.b=b;ALL.push(l)}));
// Materi lengkap per topik dimuat dari topik.js (hasil build dari topik/**/*.md).
const TOPIK=window.TOPIK||{};
ALL.forEach(l=>{if(TOPIK[l.id])Object.assign(l,TOPIK[l.id])});
const KEY=P.storageKey+'-map-v1',TK=P.storageKey+'-theme';
// Urutan tombol sebelumnya/berikutnya: jalur belajar kalau ada, kalau tidak urutan cabang dan topik.
const ORDER=PATH?PATH.flatMap(([s,ids],si)=>ids.map(id=>({id,stage:s,si}))):ALL.map(l=>({id:l.id}));
const st={view:PATH?'path':'domain',done:{},closed:Object.fromEntries((P.closed||[]).map(id=>[id,1]))};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(s.done)st.done=s.done;if(s.closed)st.closed=s.closed;if(PATH&&(s.view==='domain'||s.view==='path'))st.view=s.view}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=id=>ALL.find(l=>l.id===id);
// Tombol ke cabang/topik lain dari teks konten: [[id]] atau [[id|label]].
const ref=(id,t)=>{const b=bById(id);if(b)return `<button class="crumb" data-bs="${b.id}" data-c="${b.c}">${t||esc(b.short)}</button>`;const l=byId(id);return l?`<button class="crumb" data-l="${l.id}" data-c="${l.b.c}">${t||esc(l.t)}</button>`:(t||esc(id))};
const fmt=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
  .replace(/\[\[([\w-]+)(?:\|([^\]]+))?\]\]/g,(_,id,t)=>ref(id,t))
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const orList=a=>a.length>1?a.slice(0,-1).join(', ')+', atau '+a[a.length-1]:a.join('');
const linksHtml=ls=>`<ul class="lk">${ls.map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>`;

// Dua tampilan peta: per jalur belajar (tahap) atau per domain ujian.
// Warna cabang tahap = warna domain yang paling banyak muncul di tahap itu.
const topC=ids=>{const n={};ids.forEach(id=>{const c=byId(id).b.c;n[c]=(n[c]||0)+1});return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]};
const PG=(PATH||[]).map(([s,ids],si)=>({id:'p'+si,c:topC(ids),short:`${si+1}. ${s}`,full:`Tahap ${si+1} jalur belajar: ${s}`,w:0,path:true,
  know:'Topik di tahap ini, berurutan sesuai jalur belajar. Warna cabang mengikuti domain yang paling banyak di tahap ini; warna titik menunjukkan domain asal tiap topik.',L:ids.map(byId)}));
const pathView=()=>PATH&&st.view==='path';
const G=()=>pathView()?PG:B;
function bById(id){return B.find(b=>b.id===id)||PG.find(b=>b.id===id)}
const num=l=>ORDER.findIndex(o=>o.id===l.id)+1;
const lab=l=>pathView()?`${num(l)}. ${l.t}`:l.t;

// ---------- kerangka halaman ----------
document.body.insertAdjacentHTML('afterbegin',`<header class="band">
  ${P.home!==false?`<a class="home" href="${esc(P.home||'../index.html')}"><span aria-hidden="true">←</span> Semua pembelajaran</a>`:''}
  <h1>${esc(P.title)}</h1>
  <p class="sub">${esc(P.subtitle||'')}</p>
  <p class="vert" aria-hidden="true">学習地図</p>
  <p class="lede">${fmt(P.lede||'')} <span class="vk"></span> cabang berwarna untuk membuka atau menutupnya, <span class="vk lc"></span> topik untuk membaca penjelasan dan jebakan ujiannya.</p>
  ${P.facts?`<ul class="facts">${P.facts.map(([n,t])=>`<li><b>${esc(n)}</b>${esc(t)}</li>`).join('')}</ul>`:''}
  ${B.some(b=>b.w)?`<div class="weights" id="weights" aria-label="Bobot domain ujian"></div>
  <p class="wcap">Bobot tiap domain. Tebal cabang di peta mengikuti angka ini.</p>`:''}
</header>
<div class="tools" id="tools">
  <div class="search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <input id="q" type="search" placeholder="Cari topik${EX[0]?', mis. '+esc(EX[0]):''}" aria-label="Cari topik" autocomplete="off" enterkeyhint="search">
    <button class="qx" id="qx" aria-label="Hapus pencarian" data-tip="Hapus pencarian" hidden>×</button>
  </div>
  ${PATH?`<div class="seg" role="group" aria-label="Tampilan peta"><button data-view="path" aria-pressed="true"><span class="ll">Per jalur belajar</span><span class="ls" aria-hidden="true">Jalur</span></button><button data-view="domain" aria-pressed="false"><span class="ll">Per domain</span><span class="ls" aria-hidden="true">Domain</span></button></div>`:''}
  <div class="acts">
    <button class="btn" id="openAll">Buka<span class="lg"> semua</span></button>
    <button class="btn" id="closeAll">Tutup<span class="lg"> semua</span></button>
    <button class="btn" id="overview">Ringkasan</button>
    <label class="sw"><input type="checkbox" role="switch" id="theme"><span>Gelap</span></label>
  </div>
  <div class="prog"><span class="tot" id="tot" aria-live="polite"></span><div class="bar" aria-hidden="true"><i id="bar"></i></div><span class="pv" id="pv" aria-hidden="true"></span></div>
</div>
<main class="main">
  <div class="map" id="map"></div>
  <aside id="panel" aria-label="Penjelasan topik"><div class="ph" id="ph"><span class="grab" aria-hidden="true"></span><button class="fsr" id="fsr" aria-pressed="false" aria-label="Baca layar penuh" data-tip="Baca layar penuh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button><button class="x" data-close="1" aria-label="Tutup panel" data-tip="Tutup">×</button></div><div id="pc" aria-live="polite"></div></aside>
</main>
<div class="scrim" id="scrim" aria-hidden="true"></div>
<footer>
  ${P.footer?fmt(P.footer)+' ':''}Centang progres hanya tersimpan di browser ini.
</footer>`);

const ctx=document.createElement('canvas').getContext('2d');
const tw=(t,f)=>{ctx.font=f;return ctx.measureText(t).width};
const FL='500 14.5px "Zen Kaku Gothic New", system-ui, sans-serif',FS='700 14.5px "Zen Kaku Gothic New", system-ui, sans-serif',FBB='21px Anton, Impact, sans-serif',FBS='17px Anton, Impact, sans-serif',FXB='700 12px "Archivo Narrow", "Arial Narrow", sans-serif',FXS='700 11px "Archivo Narrow", "Arial Narrow", sans-serif';
let q='',sel={type:'root'},lastW=-1;
const hay=l=>(l.t+' '+(l.d||'')+' '+(l.pts||[]).join(' ')+' '+(l.trap||'')+' '+(l.code||'')+' '+(l.why||'')+' '+(l.concepts||[]).map(k=>k.h+' '+k.def).join(' ')).toLowerCase();
const match=l=>!q||hay(l).includes(q);
const bMatch=b=>!q||b.L.some(match);
const isOpen=b=>q?bMatch(b):!st.closed[b.id];
const doneN=b=>b.L.filter(l=>st.done[l.id]).length;
const sub=b=>b.w?`${b.w}% · ~${b.q} soal · ${doneN(b)}/${b.L.length}`:`${doneN(b)}/${b.L.length} dipahami`;
const map=document.getElementById('map'),panel=document.getElementById('panel');
const weights=document.getElementById('weights');
if(weights)weights.innerHTML=B.filter(b=>b.w).map((b,i)=>`<span data-c="${b.c}" style="flex:${b.w}" title="${esc(b.full)}"><span class="wd">D${i+1} · </span>${b.w}%</span>`).join('');

const coarse=matchMedia('(pointer:coarse)');
function drawSvg(W){
  const B=G();
  const ROW=coarse.matches?40:30,GAP=18,PAD=28,RX=4,HH=ROW-4;
  const up=t=>t.toUpperCase(),meta=b=>b.w?`${b.w}% · ~${b.q} soal`:'',cnt=b=>`${doneN(b)}/${b.L.length}`;
  const lwid=l=>tw(lab(l),FS)+24,leafMax=Math.max(...B.flatMap(b=>b.L.map(lwid)));
  // kartu besar bila seluruh pohon (semua cabang terbuka) muat; kalau tidak, kartu ringkas
  let big,FB,FX,lw,RW,RH,BX,NH,TS,BW,LX,full;
  for(big of [true,false]){
    FB=big?FBB:FBS;FX=big?FXB:FXS;lw=t=>tw(up(t),FX)+t.length*(big?1.7:1.55);
    RW=big?150:132;RH=big?86:74;BX=RX+RW+(big?44:36);NH=big?66:56;TS=big?36:31;
    // satu lebar untuk semua kartu: judul terpanjang, atau meta + bilah kemajuan minimal + hitungan
    BW=Math.ceil(Math.max(...B.map(b=>Math.max(tw(up(b.short),FB)+b.short.length*(big?.42:.34)+12,(b.w?lw(meta(b))+12:0)+(big?80:56)+10+lw(cnt(b))))))+66;
    LX=BX+BW+(big?44:34);
    full=LX+leafMax+24;
    if(full<=W)break;
  }
  // pusatkan pohon terhadap lebarnya saat SEMUA cabang terbuka, supaya peta tidak bergeser saat cabang dibuka/ditutup
  const ox=Math.max(0,Math.floor((W-full)/2)),cntW=Math.max(...B.map(b=>lw(cnt(b))));
  let y=PAD;
  B.forEach(b=>{
    const n=b.L.length,open=isOpen(b),h=open?Math.max(n*ROW,NH+10):NH+10;
    b.y=y+h/2;
    if(open){const o=y+(h-n*ROW)/2;b.ly=b.L.map((_,j)=>o+j*ROW+ROW/2)}else b.ly=null;
    y+=h+GAP;
  });
  const H=y-GAP+PAD;
  // keep the root near the top so it stays on screen when many branches are open
  const rootY=Math.max(PAD+RH/2,Math.min((B[0].y+B[B.length-1].y)/2,280));
  const cur=Math.max(BX+BW+12,...B.filter(b=>b.ly).map(b=>LX+Math.max(...b.L.map(lwid))+24));
  const SW=Math.max(W,ox+cur);
  let s=`<svg class="${big?'big':''}" width="${SW}" height="${H}" viewBox="0 0 ${SW} ${H}" role="img" aria-label="Mind map ${esc(P.code)} ${pathView()?'per tahap jalur belajar':'per domain ujian'}"><g transform="translate(${ox} 0)">`;
  B.forEach(b=>{
    const sw=b.w?2+b.w*.34:3,x1=RX+RW,x2=BX,mx=(x1+x2)/2;
    s+=`<path d="M${x1} ${rootY}C${mx} ${rootY} ${mx} ${b.y} ${x2} ${b.y}" class="ed ${bMatch(b)?'':'dim'}" style="stroke:var(--${b.c}e);stroke-width:${sw}"${b.w||b.path?'':' stroke-dasharray="2 7"'}/>`;
  });
  B.forEach(b=>{
    if(!b.ly)return;
    const x1=BX+BW;
    b.L.forEach((l,j)=>{
      const c=l.b.c,y2=b.ly[j],mx=(x1+LX)/2,on=sel.type==='leaf'&&sel.l===l,m=match(l),d=st.done[l.id];
      s+=`<path d="M${x1} ${b.y}C${mx} ${b.y} ${mx} ${y2} ${LX} ${y2}" class="ed ${m?'':'dim'}" style="stroke:var(--${c}e);stroke-dasharray:var(--${c}d,none)"/>`;
      const w=tw(lab(l),on?FS:FL)+(d?20:0)+24;
      s+=`<g class="lf ${m?'':'dim'} ${on?'on':''}" data-l="${l.id}" tabindex="0" role="button" aria-label="${esc(l.t)}${d?' (sudah dipahami)':''}">`
       +`<rect class="hit" x="${LX-11}" y="${y2-HH/2}" width="${w+11}" height="${HH}" rx="2"/>`
       +`<circle class="dt" cx="${LX}" cy="${y2}" r="5" style="fill:${d?`var(--${c}e)`:'var(--bg)'}"/>`
       +`<text x="${LX+13}" y="${y2}" dy=".35em">${esc(lab(l))}${d?'<tspan font-weight="700"> ✓</tspan>':''}</text></g>`;
    });
  });
  B.forEach(b=>{
    const open=isOpen(b),x=BX,t=b.y-NH/2,k=BX+BW-38,cy=t+TS+(NH-TS)/2,n=b.L.length,dn=doneN(b);
    const m=meta(b),bx=x+14+(m?lw(m)+12:0),be=k-14-cntW-10,bw=Math.max(0,be-bx);
    s+=`<g class="br ${bMatch(b)?'':'dim'}" data-b="${b.id}" data-c="${b.c}" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(b.short)}, ${dn} dari ${n} topik dipahami">`
     +`<rect class="ns" x="${x+5}" y="${t+5}" width="${BW}" height="${NH}"/><g class="g0">`
     +`<rect class="nb" x="${x}" y="${t}" width="${BW}" height="${NH}"/>`
     +`<rect x="${x+1}" y="${t+1}" width="${BW-2}" height="${TS-1}" style="fill:var(--k)"/>`
     +`<rect x="${x+1}" y="${t+1}" width="6" height="${TS-1}" style="fill:var(--kb)"/>`
     +`<path d="M${x} ${t+TS}h${BW}" style="stroke:var(--fg);stroke-width:2"/>`
     +`<text class="bt" transform="translate(${x+14} ${t+TS-(big?9:8)}) skewX(-6)" style="fill:var(--kt)">${esc(b.short)}</text>`
     +(m?`<text class="bs" x="${x+14}" y="${cy}" dy=".35em">${esc(m)}</text>`:'')
     +`<rect class="pt" x="${bx}" y="${cy-4}" width="${bw}" height="8"/>`
     +(dn?`<rect class="pf" x="${bx}" y="${cy-4}" width="${bw*dn/n}" height="8"/>`:'')
     +`<text class="bs" x="${k-14}" y="${cy}" dy=".35em" text-anchor="end">${cnt(b)}</text>`
     +`<g class="tg" aria-hidden="true"><rect x="${k}" y="${b.y-12}" width="24" height="24"/><path d="M${k+6} ${b.y}h12${open?'':`M${k+12} ${b.y-6}v12`}"/></g>`
     +`</g><title>${open?'Klik untuk menutup':'Klik untuk membuka'} cabang</title></g>`;
  });
  const cx=RX+RW/2,rt=rootY-RH/2;
  s+=`<g class="rt" data-r="1" tabindex="0" role="button" aria-label="Ringkasan ujian">`
   +`<rect class="ns" x="${RX+5}" y="${rt+5}" width="${RW}" height="${RH}"/><rect class="nb" x="${RX}" y="${rt}" width="${RW}" height="${RH}"/>`
   +`<g transform="translate(${cx} ${rootY+(big?8:6)}) skewX(-6)"><text class="r1s" x="2" y="2" text-anchor="middle">${esc(P.code)}</text><text class="r1" text-anchor="middle">${esc(P.code)}</text></g>`
   +`<text x="${cx}" y="${rootY+(big?30:26)}" text-anchor="middle" class="r2">ringkasan ujian</text></g></g></svg>`;
  map.innerHTML=s;
}

function drawList(){
  const B=G();
  map.innerHTML=`<button class="rootbtn" data-r="1">${esc(P.code)} · ringkasan ujian</button>`+B.map(b=>{
    const open=isOpen(b);
    return `<section class="ob" data-c="${b.c}"><button class="obh" data-b="${b.id}" aria-expanded="${open}"><span class="dot"></span><span class="obn">${esc(b.short)}</span><span class="obs">${esc(sub(b))}</span><span class="chev">${open?'−':'+'}</span></button>`
     +(open?`<div class="obl">${b.L.map(l=>{const d=st.done[l.id],on=sel.type==='leaf'&&sel.l===l;return `<button class="obi ${match(l)?'':'dim'} ${on?'on':''}" data-l="${l.id}" data-c="${l.b.c}"><span class="dot ${d?'f':''}"></span><span>${esc(lab(l))}${d?' ✓':''}</span></button>`}).join('')}</div>`:'')+`</section>`;
  }).join('');
}

function draw(force){
  const W=map.clientWidth;
  if(!force&&W===lastW)return;
  lastW=W;
  const f=document.activeElement,inMap=f&&map.contains(f),key=inMap&&(f.dataset?.l?'l:'+f.dataset.l:f.dataset?.b?'b:'+f.dataset.b:f.dataset?.r?'r':null);
  if(W<600)drawList();else drawSvg(W);
  const hits=q?ALL.filter(match).length:-1;
  if(hits===0)map.insertAdjacentHTML('afterbegin',`<p class="empty" role="status"><span>Tidak ada topik yang cocok dengan <b>“${esc(q)}”</b>.${EX.length?` Coba kata lain, mis. ${orList(EX.slice(-3).map(x=>`<i>${esc(x)}</i>`))}.`:''}</span></p>`);
  else if(hits>0)map.insertAdjacentHTML('afterbegin',`<p class="empty hit" role="status"><span><b>${hits}</b> topik cocok dengan “${esc(q)}”.</span></p>`);
  if(key){const [k,v]=key.split(':');const el=map.querySelector(k==='r'?'[data-r]':`[data-${k}="${v}"]`);if(el)el.focus({preventScroll:true})}
  const n=ALL.filter(l=>st.done[l.id]).length;
  document.getElementById('tot').textContent=`Topik dipahami: ${n} dari ${ALL.length}`;
  document.getElementById('pv').textContent=`${n}/${ALL.length}`;
  document.getElementById('bar').style.width=(n/ALL.length*100)+'%';
}

// Satu bagian panel "Ringkasan ujian" dari peta.js: h, box {h,t}, p, path, ul, ol, links.
const pathList=()=>`<ol>${PATH.map(([s,ids])=>{const f=byId(ids[0]);return `<li><button class="crumb" data-l="${f.id}" data-c="${f.b.c}">${esc(s)}</button> (${ids.length} topik)</li>`}).join('')}</ol>`;
const secHtml=s=>(s.h?`<h3>${esc(s.h)}</h3>`:'')
  +(s.box?`<div class="trap"><b>${esc(s.box.h)}</b>${fmt(s.box.t)}</div>`:'')
  +(s.p?`<p>${fmt(s.p)}</p>`:'')
  +(s.path&&PATH?pathList():'')
  +(s.ul?`<ul>${s.ul.map(x=>`<li>${fmt(x)}</li>`).join('')}</ul>`:'')
  +(s.ol?`<ol>${s.ol.map(x=>`<li>${fmt(x)}</li>`).join('')}</ol>`:'')
  +(s.links?linksHtml(s.links):'');
function panelHtml(){
  const ov=P.overview||{};
  if(sel.type==='root')return `<h2 tabindex="-1">Ringkasan ujian</h2>
  ${ov.kv?`<dl class="kv">${ov.kv.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${fmt(v)}</dd>`).join('')}</dl>`:''}
  ${(ov.sections||[]).map(secHtml).join('\n')}
  <h3>Cara pakai</h3>
  <p><span class="vk"></span> kotak berwarna untuk membuka atau menutup cabang. <span class="vk"></span> topik untuk membaca penjelasan, jebakan ujian, dan contoh kode. Centang “Sudah paham” untuk mengisi titiknya; progres tersimpan di browser ini saja.</p>`;
  if(sel.type==='branch'){
    const b=sel.b;
    return `<h2 tabindex="-1">${esc(b.full)}</h2>
    ${b.w?`<p><b>${b.w}%</b> dari ujian, sekitar ${b.q} soal.</p>`:''}
    <p>${fmt(b.know).replace(/^/, b.can?'<b>Yang harus diketahui:</b> ':'')}</p>
    ${b.can?`<p><b>Yang harus bisa dilakukan:</b> ${fmt(b.can)}</p>`:''}
    ${b.anti?`<div class="trap"><b>Anti-pattern di domain ini</b>${fmt(b.anti)}</div>`:''}
    <h3>Topik (${doneN(b)}/${b.L.length} dipahami)</h3>
    <ul class="leafs">${b.L.map(l=>`<li><button data-l="${l.id}" data-c="${l.b.c}"><span class="dot ${st.done[l.id]?'f':''}"></span>${esc(lab(l))}</button></li>`).join('')}</ul>`;
  }
  return leafHtml(sel.l);
}
const QA={};
function quizHtml(l){
  const a=QA[l.id]||{},n=Object.keys(a).length,score=l.quiz.filter((x,qi)=>a[qi]!=null&&x.opts[a[qi]].ok).length;
  return `<p>Jawab untuk menguji pemahamanmu. Setelah memilih, kamu langsung melihat jawaban yang benar dan alasannya.</p>
  ${l.quiz.map((x,qi)=>{const ch=a[qi],done=ch!=null;return `<div class="qz" tabindex="-1" role="group" aria-label="Soal ${qi+1}"><p class="qq">${qi+1}. ${fmt(x.q)}</p>
  ${x.opts.map((o,oi)=>`<button class="qo${done&&o.ok?' ok':''}${done&&oi===ch&&!o.ok?' bad':''}" data-q="${qi}" data-o="${oi}"${done?' disabled':''}><span class="lt">${'ABCD'[oi]}.</span>${fmt(o.t)}</button>${done&&(oi===ch||o.ok)?`<p class="qw">${fmt(o.why)}</p>`:''}`).join('')}</div>`}).join('')}
  <div class="qs" aria-live="polite">${n===l.quiz.length?`<span>Hasil: ${score} dari ${l.quiz.length} benar</span>`:`<span>${n} dari ${l.quiz.length} soal dijawab</span>`}${n?'<button class="btn" data-qreset="1">Ulangi kuis</button>':''}</div>`;
}
const codeBox=c=>`<div class="codebox"><button class="copy" data-copy="1">Salin</button><pre><code>${esc(c)}</code></pre></div>`;
const trapBox=(l,b)=>l.trap?`<div class="trap"><b>${esc(b.trapLabel||'Jebakan ujian')}</b>${fmt(l.trap)}</div>`:'';
const navHtml=(l,pv,nx)=>`<label class="done"><input type="checkbox" id="done" ${st.done[l.id]?'checked':''}> Sudah paham</label>
  <div class="nav">${pv?`<button class="pn" data-l="${pv.id}"><small>← Sebelumnya</small>${esc(pv.t)}</button>`:''}${nx?`<button class="pn nx" data-l="${nx.id}"><small>Berikutnya →</small>${esc(nx.t)}</button>`:''}</div>`;
function leafHtml(l){
  const b=l.b,i=ORDER.findIndex(o=>o.id===l.id),o=ORDER[i],pv=i>0?byId(ORDER[i-1].id):null,nx=i<ORDER.length-1?byId(ORDER[i+1].id):null;
  const head=`<button class="crumb" data-bs="${b.id}" data-c="${b.c}">${esc(b.short)}${b.w?' · '+b.w+'%':''}</button>
  ${o&&o.stage?`<p class="path">Jalur belajar · Tahap ${o.si+1}: ${esc(o.stage)} · Topik ${i+1} dari ${ORDER.length}</p>`:''}
  <h2 tabindex="-1">${esc(l.t)}</h2>`;
  if(l.why){
    const rel=(l.related||[]).map(byId).filter(Boolean);
    return `${head}
  <h3>Why This Matters</h3><p>${fmt(l.why)}</p>
  <h3>Core Concepts</h3>
  ${l.concepts.map(k=>`<h4>${fmt(k.h)}</h4><p>${fmt(k.def)}</p><ul>${k.pts.map(p=>`<li>${fmt(p)}</li>`).join('')}</ul>`).join('')}
  ${trapBox(l,b)}
  <h3>Worked Examples</h3><p>${fmt(l.exIntro)}</p>
  ${l.examples.map((x,j)=>`<div class="ex"><p class="ext">Contoh ${j+1}: ${fmt(x.title)}</p><p>${fmt(x.ctx)}</p><ol>${x.steps.map(s=>`<li><b>${fmt(s.h)}:</b> ${fmt(s.t)}</li>`).join('')}</ol>${x.code?codeBox(x.code):''}</div>`).join('')}
  ${l.quiz?`<h3>Kuis</h3><div id="quiz">${quizHtml(l)}</div>`:''}
  <h3>Let's Keep Learning</h3>
  <p>${fmt(l.keep||'')}</p>
  ${rel.length?`<div class="rel">${rel.map(r=>`<button class="pn" data-l="${r.id}" data-c="${r.b.c}">${esc(r.t)}</button>`).join('')}</div>`:''}
  ${navHtml(l,pv,nx)}`;
  }
  return `${head}
  <p>${fmt(l.d)}</p>
  ${l.pts?`<ul>${l.pts.map(p=>`<li>${fmt(p)}</li>`).join('')}</ul>`:''}
  ${trapBox(l,b)}
  ${l.code?codeBox(l.code):''}
  ${l.links?linksHtml(l.links):''}
  ${navHtml(l,pv,nx)}`;
}

const pc=document.getElementById('pc'),scrim=document.getElementById('scrim'),tools=document.getElementById('tools');
const isSheet=()=>innerWidth<1200;
let opener=null;
function renderPanel(){pc.innerHTML=panelHtml();panel.scrollTop=0}
function openSheet(){
  if(!isSheet())return;
  if(!document.body.classList.contains('sheet'))opener=document.activeElement;
  document.body.classList.add('sheet');
  pc.querySelector('h2')?.focus({preventScroll:true});
}
function closeSheet(){
  if(!document.body.classList.contains('sheet'))return;
  document.body.classList.remove('sheet');
  panel.style.transform='';
  const k=opener&&(opener.dataset?.l?`[data-l="${opener.dataset.l}"]`:opener.dataset?.r?'[data-r]':null);
  (k&&map.querySelector(k)||opener)?.focus?.({preventScroll:true});
  opener=null;
}
function select(s,open){sel=s;renderPanel();draw(true);if(open!==false)openSheet()}

function act(el){
  if(!el)return false;
  if(el.dataset.l){select({type:'leaf',l:byId(el.dataset.l)});return true}
  if(el.dataset.b){const b=bById(el.dataset.b);if(!q){st.closed[b.id]=!st.closed[b.id];save()}sel={type:'branch',b};renderPanel();draw(true);return true}
  if(el.dataset.bs){select({type:'branch',b:bById(el.dataset.bs)});return true}
  if(el.dataset.r){select({type:'root'});return true}
  return false;
}
map.addEventListener('click',e=>act(e.target.closest('[data-l],[data-b],[data-r]')));
map.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const el=e.target.closest('[data-l],[data-b],[data-r]');if(el&&el.tagName!=='BUTTON'){e.preventDefault();act(el)}}});
panel.addEventListener('click',e=>{
  const c=e.target.closest('[data-close]');if(c){closeSheet();return}
  const cp=e.target.closest('[data-copy]');
  if(cp){const t=cp.parentElement.querySelector('pre')?.textContent;if(t&&navigator.clipboard)navigator.clipboard.writeText(t).then(()=>{cp.textContent='Tersalin'},()=>{cp.textContent='Gagal menyalin'});return}
  const qo=e.target.closest('[data-q]'),qr=e.target.closest('[data-qreset]');
  if((qo||qr)&&sel.l){const id=sel.l.id,box=panel.querySelector('#quiz');
    if(qr)delete QA[id];else{const a=QA[id]||(QA[id]={}),qi=+qo.dataset.q;if(a[qi]==null)a[qi]=+qo.dataset.o}
    box.innerHTML=quizHtml(sel.l);
    (qr?box.querySelector('.qo'):box.querySelectorAll('.qz')[+(qo?.dataset.q)])?.focus({preventScroll:true});return}
  act(e.target.closest('[data-l],[data-bs],[data-r]'));
});
panel.addEventListener('change',e=>{if(e.target.id==='done'&&sel.l){if(e.target.checked)st.done[sel.l.id]=1;else delete st.done[sel.l.id];save();draw(true);renderPanel();panel.querySelector('#done')?.focus()}});
const qi=document.getElementById('q'),qx=document.getElementById('qx');
function setQ(v){q=v.trim().toLowerCase();qx.hidden=!v;draw(true)}
qi.addEventListener('input',()=>setQ(qi.value));
qi.addEventListener('keydown',e=>{if(e.key==='Enter')qi.blur();if(e.key==='Escape'&&qi.value){e.stopPropagation();qi.value='';setQ('')}});
qx.addEventListener('click',()=>{qi.value='';setQ('');qi.focus()});
// mode baca: panel penjelasan layar penuh
const fsr=document.getElementById('fsr'),bc=document.body.classList;
const ICO_IN='<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',ICO_OUT='<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>';
function setReadFs(on){
  bc.toggle('readfs',on);fsr.setAttribute('aria-pressed',String(on));
  const t=on?'Keluar dari mode baca':'Baca layar penuh';fsr.setAttribute('aria-label',t);fsr.dataset.tip=t;
  fsr.querySelector('svg').innerHTML=on?ICO_OUT:ICO_IN;fsr.focus({preventScroll:true});
}
fsr.addEventListener('click',()=>setReadFs(!bc.contains('readfs')));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(bc.contains('readfs'))setReadFs(false);else closeSheet()}
  const typing=/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'');
  if(e.key==='/'&&!typing){e.preventDefault();qi.focus()}
});
scrim.addEventListener('click',closeSheet);
document.getElementById('openAll').addEventListener('click',()=>{st.closed={};save();draw(true)});
document.getElementById('closeAll').addEventListener('click',()=>{G().forEach(b=>st.closed[b.id]=1);save();draw(true)});
const viewBtns=[...document.querySelectorAll('[data-view]')];
const syncView=()=>viewBtns.forEach(v=>v.setAttribute('aria-pressed',String(v.dataset.view===st.view)));
viewBtns.forEach(v=>v.addEventListener('click',()=>{st.view=v.dataset.view;save();syncView();draw(true);if(sel.type==='leaf')renderPanel()}));
syncView();
document.getElementById('overview').addEventListener('click',()=>select({type:'root'}));

// theme: JDS switch "Gelap" (follows the device until the user picks one)
const root=document.documentElement,dark=matchMedia('(prefers-color-scheme: dark)'),tsw=document.getElementById('theme');
try{const t=localStorage.getItem(TK);if(t)root.dataset.theme=t}catch(e){}
const isDark=()=>(root.dataset.theme||(dark.matches?'dark':'light'))==='dark';
tsw.checked=isDark();
dark.addEventListener?.('change',()=>{tsw.checked=isDark()});
tsw.addEventListener('change',()=>{
  const nx=tsw.checked?'dark':'light';
  root.dataset.theme=nx;try{localStorage.setItem(TK,nx)}catch(e){}
});

// swipe the sheet down by its handle to close it
{
  const ph=document.getElementById('ph');let y0=null,dy=0;
  ph.addEventListener('pointerdown',e=>{if(!isSheet()||bc.contains('readfs')||e.target.closest('button'))return;y0=e.clientY;dy=0;panel.classList.add('drag');ph.setPointerCapture(e.pointerId)});
  ph.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);panel.style.transform=`translateY(${dy}px)`});
  const end=()=>{if(y0===null)return;y0=null;panel.classList.remove('drag');panel.style.transform='';if(dy>80)closeSheet()};
  ph.addEventListener('pointerup',end);ph.addEventListener('pointercancel',end);
}

// keep the sticky panel below the sticky toolbar
new ResizeObserver(()=>root.style.setProperty('--th',tools.offsetHeight+'px')).observe(tools);
addEventListener('resize',()=>{if(!isSheet())document.body.classList.remove('sheet')});
// phone: hide the toolbar while scrolling down, bring it back on scroll up
{
  let lastY=scrollY;const band=document.querySelector('.band');
  addEventListener('scroll',()=>{
    const y=scrollY,d=y-lastY;
    if(innerWidth>760||y<band.offsetHeight+tools.offsetHeight||document.activeElement===qi)tools.classList.remove('away');
    else if(d>6)tools.classList.add('away');
    else if(d<-6)tools.classList.remove('away');
    if(Math.abs(d)>6)lastY=y;
  },{passive:true});
  qi.addEventListener('focus',()=>tools.classList.remove('away'));
}
coarse.addEventListener?.('change',()=>draw(true));

const ro=new ResizeObserver(()=>draw(false));
ro.observe(map);
renderPanel();
draw(true);
// Tautan langsung ke topik: cca-f/#d1-0 atau index.html#d1-0 (dipakai tombol "lanjut belajar" di beranda).
{const l=byId(decodeURIComponent(location.hash.slice(1)));
 if(l){const o=ORDER.find(o=>o.id===l.id);delete st.closed[pathView()&&o&&o.si!=null?'p'+o.si:l.b.id];select({type:'leaf',l})}}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>draw(true));
}
