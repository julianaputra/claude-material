// Beranda: daftar pembelajaran. Konten ada di daftar.js (window.BERANDA) dan peta.js tiap folder.
// Setiap peta.js dimuat bergiliran (bisa dibuka langsung dari file://, tanpa server), lalu
// judul, fakta, bobot domain, jumlah topik, dan progres (localStorage peta itu) diringkas jadi kartu.
{
const D=window.BERANDA;
if(!D){document.body.insertAdjacentHTML('afterbegin','<p style="padding:2rem">daftar.js tidak ditemukan atau gagal dimuat.</p>');throw new Error('window.BERANDA tidak ada')}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TK='beranda-theme';

document.body.insertAdjacentHTML('afterbegin',`<header class="band">
  <h1>${esc(D.title)}</h1>
  <p class="sub">${esc(D.subtitle||'')}</p>
  <p class="vert" aria-hidden="true">学習一覧</p>
  <p class="lede">${esc(D.lede||'')}</p>
  <ul class="facts" id="sum"></ul>
</header>
<div class="tools hm-tools">
  <h2 class="lbl hm-h">Daftar pembelajaran</h2>
  <label class="sw"><input type="checkbox" role="switch" id="theme">Gelap</label>
</div>
<main class="hm-list" id="list" aria-live="polite"></main>
<footer>${esc(D.footer||'')}</footer>`);

// muat satu peta.js, ambil window.PETA-nya, lalu kosongkan lagi untuk peta berikutnya
const load=dir=>new Promise(res=>{
  delete window.PETA;
  const s=document.createElement('script');
  s.src=dir+'/peta.js';
  s.onload=()=>{const p=window.PETA;delete window.PETA;res(p||null)};
  s.onerror=()=>res(null);
  document.head.appendChild(s);
});

const card=(it,P,i)=>{
  const href=`${it.dir}/index.html`;
  if(!P)return `<article class="hm-card"><div class="hm-top"><span class="hm-no">${String(i+1).padStart(2,'0')}</span><h3 class="hm-code">${esc(it.dir)}</h3></div>
    <div class="hm-body"><p>${esc(it.dir)}/peta.js tidak bisa dimuat.</p></div></article>`;
  const all=[];P.branches.forEach(b=>b.L.forEach((l,k)=>all.push({id:b.id+'-'+k,t:l.t,b})));
  const order=P.path&&P.path.length?P.path.flatMap(([,ids])=>ids):all.map(l=>l.id);
  let done={};try{done=JSON.parse(localStorage.getItem(P.storageKey+'-map-v1')||'{}').done||{}}catch(e){}
  const n=all.filter(l=>done[l.id]).length,pct=all.length?Math.round(n/all.length*100):0;
  const nextId=order.find(id=>!done[id]),next=all.find(l=>l.id===nextId);
  const doms=P.branches.filter(b=>b.w);
  const go=n===0?'Mulai belajar':next?'Lanjut belajar':'Ulangi materi';
  return `<article class="hm-card">
  <div class="hm-top">
    <span class="hm-no">${String(i+1).padStart(2,'0')}</span>
    <h3 class="hm-code"><a href="${href}">${esc(P.code)}</a></h3>
  </div>
  <div class="hm-body">
    <p class="hm-st lbl">${esc(it.status||'')}</p>
    <p class="hm-name">${esc(it.name||P.title)}</p>
    <p class="hm-meta">${doms.length} domain · ${all.length} topik</p>
    ${doms.length?`<div class="hm-w" aria-hidden="true">${doms.map(b=>`<span data-c="${b.c}" style="flex:${b.w}" title="${esc(b.full)} · ${b.w}%"></span>`).join('')}</div>`:''}
    <div class="hm-prog">
      <p class="lbl"><span>Progres</span><span>${n}/${all.length} · ${pct}%</span></p>
      <div class="hm-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${n}" aria-label="Topik dipahami ${esc(P.code)}"><i style="width:${pct}%"></i></div>
    </div>
    <a class="btn" href="${next?`${href}#${next.id}`:href}" title="${next?'Berikutnya: '+esc(next.t):'Semua topik sudah dicentang'}">${go}</a>
  </div>
</article>`;
};

(async()=>{
  const list=document.getElementById('list'),rows=[];
  for(const it of D.items)rows.push([it,await load(it.dir)]);
  list.innerHTML=rows.map(([it,P],i)=>card(it,P,i)).join('');
  // ringkasan di header
  let maps=0,topics=0,doneAll=0;
  rows.forEach(([,P])=>{if(!P)return;maps++;let d={};try{d=JSON.parse(localStorage.getItem(P.storageKey+'-map-v1')||'{}').done||{}}catch(e){}
    P.branches.forEach(b=>b.L.forEach((l,k)=>{topics++;if(d[b.id+'-'+k])doneAll++}))});
  document.getElementById('sum').innerHTML=[[maps,'peta belajar'],[topics,'topik'],[doneAll,'sudah dipahami']].map(([v,t])=>`<li><b>${v}</b>${t}</li>`).join('');
})();

// tema: ikut perangkat sampai pengguna memilih
const root=document.documentElement,dark=matchMedia('(prefers-color-scheme: dark)'),tsw=document.getElementById('theme');
try{const t=localStorage.getItem(TK);if(t)root.dataset.theme=t}catch(e){}
const isDark=()=>(root.dataset.theme||(dark.matches?'dark':'light'))==='dark';
tsw.checked=isDark();
dark.addEventListener?.('change',()=>{tsw.checked=isDark()});
tsw.addEventListener('change',()=>{const nx=tsw.checked?'dark':'light';root.dataset.theme=nx;try{localStorage.setItem(TK,nx)}catch(e){}});
}
