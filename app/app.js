const KEY='wt_rows_v3',LKEY='wt_rows_v2',HK='wt_head_v2';
const $=s=>document.querySelector(s);
const fa=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const up=s=>String(s==null?'':s).replace(/[a-z]/g,c=>c.toUpperCase());
const M=r=>Math.round(Number(r.t)*1000);
const tsum=l=>l.reduce((a,r)=>a+M(r),0)/1000;
let rows=[],legacy=null;try{rows=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
try{if(localStorage.getItem(KEY)===null){const o=JSON.parse(localStorage.getItem(LKEY)||'[]');if(Array.isArray(o)&&o.length)legacy={rows:o,mode:'start'}}}catch(e){}
const save=()=>localStorage.setItem(KEY,JSON.stringify(rows));
const types=['شركة','تريلا','قلاب','نصف نقل'];
const CUST=['المصريين','العز'],CAT=['الخشنة','البونص'];
const GROUPS=[];CUST.forEach(c=>CAT.forEach(k=>GROUPS.push({c,k,name:c+' '+k})));
const isCo=r=>String(r.vtype).trim()==='شركة';
const SH={day:'نهاري',night:'ليلي'};
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function defHead(){const d=new Date(),h=d.getHours();if(h<8)d.setDate(d.getDate()-1);return{date:iso(d),shift:(h>=8&&h<20)?'day':'night'}}
let head=defHead();
try{const s=JSON.parse(localStorage.getItem(HK)||'null');if(s&&s.date)head=s}catch(e){}
head.vessels=head.vessels||{};head.closed=head.closed||{};head.vlist=head.vlist||{};
const saveHead=()=>localStorage.setItem(HK,JSON.stringify(head));
(function normUpper(){let ch=false;
  rows.forEach(r=>{['plate','vtype','note'].forEach(k=>{const v=up(r[k]);if(v!==r[k]){r[k]=v;ch=true}});
    if(r.vessel!==undefined){const v=up(r.vessel);if(v!==r.vessel){r.vessel=v;ch=true}}});
  Object.keys(head.vessels||{}).forEach(k=>{const m=head.vessels[k]||{};Object.keys(m).forEach(c=>{const v=up(m[c]);if(v!==m[c]){m[c]=v;ch=true}})});
  Object.keys(head.vlist||{}).forEach(c=>{const a=head.vlist[c]||[],b=[...new Set(a.map(up).filter(Boolean))];if(JSON.stringify(a)!==JSON.stringify(b)){head.vlist[c]=b;ch=true}});
  if(ch){save();saveHead()}})();
let USER=localStorage.getItem('wt_user')||'';
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
let prev=false,ed=null,tab='add',rv={date:head.date,shift:'all'},printSet=null;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)}
function fmtDate(d){const [y,m,dd]=d.split('-');return dd+'/'+m+'/'+y}
function opts(base,k){return [...new Set([...base,...rows.map(r=>r[k]).filter(Boolean)])].map(x=>`<option value="${esc(x)}">`).join('')}
const H='<th>#</th><th>رقم العربية</th><th>نوع السيارة</th><th>العميل</th><th>نوع البضاعة</th><th>الوزن الصافي (طن)</th>',HN='<th>ملاحظات</th>';
const cells=(r,i,wn)=>`<td>${i+1}</td><td>${esc(r.plate)}</td><td>${esc(r.vtype)}</td><td>${esc(r.customer)}</td><td>${esc(r.goods)}</td><td>${fa(r.t)}</td>${wn?`<td class="wt-note">${esc(r.note||'')}</td>`:''}`;
const gsum=g=>tsum(g.items);
// vessel names are stored per report date+shift in head only for the active shift; keep per-key map
function vk(date,shift){return date+'|'+shift}
const isCl=(d,s)=>!!head.closed[vk(d,s)];
const CLMSG='الوردية دي مقفولة. افتحها من «تقفيل يومية» الأول.';
function vnames(c){const seen=[];rows.slice().sort((a,b)=>b.id-a.id).forEach(r=>{if((!c||r.customer===c)&&r.vessel&&!seen.includes(r.vessel))seen.push(r.vessel)});
  ((head.vlist&&head.vlist[c])||[]).slice().reverse().forEach(n=>{n=up(n);if(n&&!seen.includes(n))seen.push(n)});return seen}
function addVName(c,n){n=up(String(n||'').trim());if(!n)return;head.vlist=head.vlist||{};head.vlist[c]=head.vlist[c]||[];if(!head.vlist[c].map(up).includes(n))head.vlist[c].push(n)}
let VF='all';
const vopts=date=>{const a=new Set();let em=false,lg=false;rows.filter(r=>r.date===date).forEach(r=>{if(r.vessel===undefined)lg=true;else if(r.vessel==='')em=true;else a.add(r.vessel)});return {names:[...a].sort(),em,lg}};
const vfilt=l=>VF==='all'?l:l.filter(r=>VF==='__legacy'?r.vessel===undefined:VF==='__empty'?r.vessel==='':r.vessel===VF);
const vsel=date=>{const o=vopts(date);if(VF!=='all'&&VF!=='__legacy'&&VF!=='__empty'&&!o.names.includes(VF))VF='all';return `<div class="field"><label>السفينة</label><select id="vfilter"><option value="all">كل السفن</option>${o.names.map(n=>`<option value="${esc(n)}" ${VF===n?'selected':''}>${esc(n)}</option>`).join('')}${o.em?`<option value="__empty" ${VF==='__empty'?'selected':''}>بدون اسم سفينة</option>`:''}${o.lg?`<option value="__legacy" ${VF==='__legacy'?'selected':''}>غير محددة (قديمة)</option>`:''}</select></div>`};
function vessels(date,shift){return (head.vessels[vk(date,shift)])||{}}
function build(list){
  const co=list.filter(isCo),rest=list.filter(r=>!isCo(r));
  const g=GROUPS.map(x=>({...x,items:rest.filter(r=>r.customer===x.c&&r.goods===x.k)}));
  const other=rest.filter(r=>!GROUPS.some(x=>x.c===r.customer&&x.k===r.goods));
  if(other.length)g.push({name:'أخرى',items:other});
  g.push({name:'سيارات الشركة',company:true,items:co});
  const out=[];
  g.forEach(x=>{
    if(!x.items.length){out.push(x);return}
    const ks=[];x.items.forEach(r=>{const k=r.vessel===undefined?'\u0001':r.vessel;if(!ks.includes(k))ks.push(k)});
    ks.sort((a,b)=>a==='\u0001'?1:b==='\u0001'?-1:a.localeCompare(b));
    ks.forEach(k=>out.push({...x,items:x.items.filter(r=>(r.vessel===undefined?'\u0001':r.vessel)===k),vessel:k==='\u0001'?'':k,legacy:k==='\u0001'}));
  });
  return out;
}
function vline(date,shift,g){return g.legacy?'غير محددة (عربيات قديمة)':(g.vessel||'')}
function groupHtml(g,date,shift,del){
  const vl=vline(date,shift,g);
  return `<div class="wt-group"><h3>${esc(g.name)}${vl?' · '+esc(vl):''} <small>${g.items.length} عربية · ${fa(gsum(g))} طن</small></h3><div style="overflow-x:auto">${g.items.length?`<table class="wt-table wt-tap"><thead><tr>${H}</tr></thead><tbody>${g.items.map((r,i)=>`<tr class="wt-row" data-edit="${r.id}">${cells(r,i,false)}</tr>${r.note?`<tr class="wt-nrow" data-edit="${r.id}"><td></td><td colspan="5">📝 ${esc(r.note)}</td></tr>`:''}`).join('')}</tbody></table>`:'<div class="wt-empty">فاضي</div>'}</div></div>`;
}
function printHtml(list,date,shiftLabel,shiftKey){
  return build(list).filter(g=>g.items.length||!g.company).map(g=>{const vl=vline(date,shiftKey,g);
  return `<section class="wt-page"><h2>كشف أوزان البضاعة · ${esc(g.name)}</h2><div class="wt-meta">سيسكو ترانس · التاريخ: ${fmtDate(date)} · الوردية: ${shiftLabel}${vl?' · السفينة: '+esc(vl):''}</div>
  <table class="wt-table"><thead><tr>${H}${HN}</tr></thead><tbody>${g.items.map((r,i)=>`<tr>${cells(r,i,true)}</tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="5">الإجمالي (${g.items.length} عربية)</td><td>${fa(gsum(g))} طن</td><td></td></tr></tfoot></table>
  <div class="wt-sign"><div>الموظف: ${esc(USER)}</div><div>المشرف</div></div></section>`}).join('');
}
function tabs(){return `<nav class="tabs" style="position:static"><button class="tab ${tab==='add'?'active':''}" data-tab="add" type="button">إضافة الأوزان</button><button class="tab ${tab==='review'?'active':''}" data-tab="review" type="button">مراجعة</button><button class="tab ${tab==='close'?'active':''}" data-tab="close" type="button">تقفيل يومية</button></nav>`}
function render(){
  if(!USER){$('#view').innerHTML=`<div class="card"><h2><span class="n">👤</span>أول مرة بس</h2><div class="field"><label>اسم الموظف</label><input id="uname" autocomplete="off" placeholder="اكتب اسمك"></div><div class="wt-actions"><button class="btn gold" id="usave" type="button">دخول</button></div><p style="color:var(--muted);font-size:12px;margin:10px 0 0">هيتحفظ على الجهاز ده ومش هيسألك تاني.</p></div>`;
    $('#usave').onclick=()=>{const v=$('#uname').value.trim();if(!v)return toast('اكتب اسمك');USER=v;localStorage.setItem('wt_user',v);render()};return}
  if(legacy){
    const l=legacy.rows,sm=l.slice(0,4).map(r=>esc(r.plate)+': '+fa(r.kg)).join(' ، ');
    $('#view').innerHTML=`<div class="wt-screen"><div class="card"><h2><span class="n">!</span>بيانات قديمة محتاجة تأكيد</h2>
    <p style="margin:0 0 8px">لقينا <b>${l.length}</b> عربية متسجلة بالنظام القديم (الوزن بالكيلو). أمثلة: ${sm}</p>
    <p style="margin:0 0 12px;color:var(--muted);font-size:13px">النظام دلوقتي بالطن. اختار الصح وإحنا مش هنغير أي رقم قبل ما تختار.</p>
    <div class="wt-actions"><button class="btn" id="lk" type="button">الأرقام دي كيلو ← حولها لطن (÷١٠٠٠)</button></div>
    <div class="wt-actions"><button class="btn ghost" id="lt" type="button">الأرقام دي أصلاً بالطن ← سيبها زي ما هي</button></div>
    ${legacy.mode==='import'?'<div class="wt-actions"><button class="btn ghost" id="lc" type="button">إلغاء الاسترجاع</button></div>':''}</div></div>`;
    const fin=div=>{const c=legacy.rows.map(r=>{const o=Object.assign({},r);o.t=Math.round((div?Number(r.kg)/1000:Number(r.kg))*1000)/1000;delete o.kg;return o});rows=legacy.mode==='import'?c:c;save();legacy=null;render();toast('تم')};
    $('#lk').onclick=()=>fin(true);$('#lt').onclick=()=>fin(false);
    if($('#lc'))$('#lc').onclick=()=>{legacy=null;render()};
    return}
  if(ed!==null){
    const r=rows.find(x=>x.id==ed);if(!r){ed=null;return render()}
    const o=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
    $('#view').innerHTML=`<div class="wt-screen"><div class="card"><h2><span class="n">✎</span>تفاصيل العربية · تعديل</h2>
    <div class="grid"><div class="field"><label>تاريخ التقرير</label><input id="e_date" type="date" value="${esc(r.date)}"></div>
    <div class="field"><label>الوردية</label><select id="e_shift"><option value="day" ${r.shift==='day'?'selected':''}>نهاري</option><option value="night" ${r.shift==='night'?'selected':''}>ليلي</option></select></div>
    <div class="field"><label>رقم العربية</label><input id="e_plate" value="${esc(r.plate)}" autocomplete="off"></div>
    <div class="field"><label>نوع السيارة</label><input id="e_vtype" value="${esc(r.vtype)}" autocomplete="off"></div>
    <div class="field"><label>العميل</label><select id="e_cust">${o(CUST,r.customer)}</select></div>
    <div class="field"><label>نوع البضاعة</label><select id="e_goods">${o(CAT,r.goods)}</select></div></div>
    <div class="grid one" style="margin-top:10px"><div class="field"><label>الوزن الصافي (طن)</label><input id="e_t" type="number" inputmode="decimal" min="0" step="0.001" value="${r.t}"></div>
    <div class="field"><label>اسم السفينة</label><input id="e_vessel" list="vn_all" value="${esc(r.vessel===undefined?'':r.vessel)}" autocomplete="off" placeholder="${r.vessel===undefined?'غير محددة (عربية قديمة)':'اكتب اسم السفينة'}"><datalist id="vn_all">${vnames('').map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
    <div class="field"><label>ملاحظات</label><textarea id="e_note" rows="3" placeholder="اكتب ملاحظة لو فيه">${esc(r.note||'')}</textarea></div></div>
    <div class="wt-actions"><button class="btn gold" id="e_save" type="button">حفظ التعديل</button><button class="btn ghost" id="e_cancel" type="button">رجوع</button></div><div class="wt-actions"><button class="btn danger" id="e_del" type="button">🗑 حذف العربية دي</button></div></div></div>`;
    $('#e_del').onclick=()=>{if(isCl(r.date,r.shift))return toast(CLMSG);if(confirm('تحذف العربية دي؟')&&confirm('تأكيد أخير: الحذف مفيهوش رجوع.')){rows=rows.filter(x=>x.id!=ed);ed=null;save();render();toast('اتحذفت')}};
    $('#e_cancel').onclick=()=>{ed=null;render()};
    $('#e_save').onclick=()=>{if(isCl(r.date,r.shift))return toast(CLMSG);const v=i=>$('#'+i).value.trim(),t=parseFloat(String($('#e_t').value).replace(',','.'));
      if(!v('e_plate'))return toast('اكتب رقم العربية');if(!v('e_vtype'))return toast('اكتب نوع السيارة');if(!(t>0))return toast('اكتب الوزن الصافي');if(!v('e_date'))return toast('اختار التاريخ');
      if(isCl(v('e_date'),v('e_shift')))return toast(CLMSG);
      Object.assign(r,{date:v('e_date'),shift:v('e_shift'),plate:up(v('e_plate')),vtype:up(v('e_vtype')),customer:v('e_cust'),goods:v('e_goods'),t:Math.round(t*1000)/1000,note:up(v('e_note'))});{const nv=up(v('e_vessel'));if(nv!==''||r.vessel!==undefined){r.vessel=nv;addVName(r.customer,nv)}}
      ed=null;save();render();toast('اتحفظ التعديل ✓')};
    return}
  let main='',pr='';
  if(tab==='add'){
    const list=rows.filter(r=>r.date===head.date&&r.shift===head.shift);
    const sum=tsum(list),v=vessels(head.date,head.shift);
    main=`${isCl(head.date,head.shift)?'<div class="card" style="border:2px solid var(--danger)"><b>🔒 الوردية دي مقفولة.</b> افتحها من «تقفيل يومية» لو عايز تضيف عربيات.</div>':''}<div class="card"><h2><span class="n">١</span>بيانات التقرير</h2>
    <div class="grid"><div class="field"><label>تاريخ التقرير</label><input id="date" type="date" value="${head.date}"></div>
    <div class="field"><label>الوردية</label><select id="shift"><option value="day" ${head.shift==='day'?'selected':''}>نهاري (٨ص - ٨م)</option><option value="night" ${head.shift==='night'?'selected':''}>ليلي (٨م - ٨ص)</option></select></div></div>
    <div class="grid" style="margin-top:10px">${CUST.map(c=>`<div class="field"><label>اسم سفينة ${c}</label><input data-vessel="${c}" list="vn_${c}" value="${esc(v[c]||'')}" autocomplete="off" placeholder="اكتب اسم السفينة"><datalist id="vn_${c}">${vnames(c).map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>`).join('')}</div><p style="color:var(--muted);font-size:12px;margin:8px 0 0">اسم السفينة بيتسجل مع كل عربية وقت تسجيلها، والخانة بتتفضى بعد الحفظ. اكتب أول حروف الاسم وهتلاقي أسامي السفن اللي استخدمتها قبل كده، أو اكتب اسم جديد. تغيير الاسم مش بيأثر على العربيات القديمة. الحروف الإنجليزي بتتحول كابيتال لوحدها.</p></div>
  <div class="card"><h2><span class="n">٢</span>تسجيل عربية</h2>
    <div class="grid">
      <div class="field"><label>رقم العربية</label><input id="plate" autocomplete="off" placeholder="مثال: ٣٤٥٦ ن"></div>
      <div class="field"><label>نوع السيارة</label><input id="vtype" list="vl" autocomplete="off" placeholder="شركة / تريلا ..."><datalist id="vl">${opts(types,'vtype')}</datalist></div>
      <div class="field"><label>العميل</label><select id="cust"><option value="">اختار العميل</option>${CUST.map(c=>`<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label>نوع البضاعة</label><select id="goods"><option value="">اختار النوع</option>${CAT.map(c=>`<option>${c}</option>`).join('')}</select></div>
    </div>
    <div class="grid one" style="margin-top:10px"><div class="field"><label>الوزن الصافي (طن)</label><input id="kg" type="number" inputmode="decimal" min="0" step="0.001" placeholder="مثال: 28.450"></div><div class="field"><label>ملاحظات (اختياري)</label><input id="note" autocomplete="off" placeholder="اكتب ملاحظة لو فيه"></div></div>
    <div class="wt-actions"><button class="btn gold" id="add" type="button">+ إضافة السيارة</button></div></div>
  <div class="card"><h2><span class="n">٣</span>الوردية الحالية</h2>
    <div class="wt-total"><div class="wt-stat"><b>${list.length}</b><span>عدد العربيات</span></div><div class="wt-stat"><b>${fa(sum)} طن</b><span>إجمالي الصافي (طن)</span></div></div>
    <p style="color:var(--muted);font-size:12px;margin:10px 0 0">شوف الجداول من تبويب «مراجعة»، واطبع من «تقفيل يومية».</p></div>`;
  }else if(tab==='close'){
    const sh=rv.shift==='all'?['day','night']:[rv.shift];
    const sets=sh.map(x=>({x,l:vfilt(rows.filter(r=>r.date===rv.date&&r.shift===x))})).filter(o=>o.l.length);
    const tot=sets.reduce((a,o)=>a+o.l.length,0),kg=tsum(sets.reduce((a,o)=>a.concat(o.l),[]));
    main=`<div class="card"><h2><span class="n">✔</span>${prev?'مراجعة الجداول قبل الطباعة':'تقفيل يومية'}</h2><div class="grid"><div class="field"><label>التاريخ</label><input id="rdate" type="date" value="${rv.date}"></div><div class="field"><label>الوردية</label><select id="rshift"><option value="all" ${rv.shift==='all'?'selected':''}>نهاري + ليلي</option><option value="day" ${rv.shift==='day'?'selected':''}>نهاري</option><option value="night" ${rv.shift==='night'?'selected':''}>ليلي</option></select></div>${vsel(rv.date)}</div>
    <div class="wt-total" style="margin-top:12px"><div class="wt-stat"><b>${tot}</b><span>عدد العربيات</span></div><div class="wt-stat"><b>${fa(kg)} طن</b><span>إجمالي الصافي</span></div></div>
    ${prev&&tot?`<div class="wt-actions"><button class="btn gold" id="doprint" type="button">✔ اعتماد وطباعة</button><button class="btn ghost" id="backprev" type="button">رجوع</button></div>
    <p style="color:var(--muted);font-size:12px;margin:8px 0 0">راجع الجداول تحت، ولو تمام اضغط «اعتماد وطباعة» وهينزل ملف PDF بالجداول. التقفيل بيتم بعد الطباعة من الزرار المنفصل.</p>`:`<div class="wt-actions"><button class="btn gold" id="showprev" type="button" ${tot?'':'disabled'}>🖨 طباعة الجداول</button></div>
    <p style="color:var(--muted);font-size:12px;margin:8px 0 0">بتفتحلك الجداول للمراجعة الأول، وبعدها «اعتماد وطباعة».</p>`}</div>
    ${prev?'':`<div class="card"><h2><span class="n">🔒</span>تقفيل الوردية</h2><p style="margin:0 0 6px;color:var(--muted);font-size:13px">بعد الطباعة اضغط تقفيل الوردية. البيانات بتفضل محفوظة، وبيتمنع التسجيل والتعديل في الوردية المقفولة لحد ما تفتحها تاني.</p>${sets.length?sets.map(o=>`<div class="wt-shiftrow"><span>وردية ${SH[o.x]} · ${o.l.length} عربية · ${isCl(rv.date,o.x)?'<b style="color:var(--danger)">مقفولة 🔒</b>':'<b>مفتوحة</b>'}</span>${isCl(rv.date,o.x)?`<button class="btn ghost" data-reopen="${o.x}" type="button">إعادة فتح</button>`:`<button class="btn gold" data-close="${o.x}" type="button">تقفيل الوردية</button>`}</div>`).join(''):'<div class="wt-empty">مفيش عربيات في التاريخ ده</div>'}</div>`}
    ${prev&&tot?`<div class="wt-prev">${sets.map(o=>printHtml(o.l,rv.date,SH[o.x],o.x)).join('')}</div>`:''}`;
    pr=sets.map(o=>printHtml(o.l,rv.date,SH[o.x],o.x)).join('');
  }else{
    const all=rows.filter(r=>r.date===rv.date&&(rv.shift==='all'||r.shift===rv.shift));
    const dates=[...new Set(rows.map(r=>r.date))].sort().reverse();
    const sh=rv.shift==='all'?['day','night']:[rv.shift];
    const blocks=sh.map(s=>{const l=vfilt(rows.filter(r=>r.date===rv.date&&r.shift===s));if(!l.length)return '';
      const sum=tsum(l);
      return `<div class="card"><h2><span class="n">${s==='day'?'☀':'🌙'}</span>وردية ${SH[s]} · ${fmtDate(rv.date)}</h2><div class="wt-total"><div class="wt-stat"><b>${l.length}</b><span>عدد العربيات</span></div><div class="wt-stat"><b>${fa(sum)} طن</b><span>إجمالي الصافي</span></div></div>${build(l).filter(g=>g.items.length||!g.company).map(g=>groupHtml(g,rv.date,s,true)).join('')}</div>`}).join('');
    main=`<div class="card"><h2><span class="n">📅</span>اختار التاريخ</h2><div class="grid"><div class="field"><label>التاريخ</label><input id="rdate" type="date" value="${rv.date}"></div><div class="field"><label>الوردية</label><select id="rshift"><option value="all" ${rv.shift==='all'?'selected':''}>الكل</option><option value="day" ${rv.shift==='day'?'selected':''}>نهاري</option><option value="night" ${rv.shift==='night'?'selected':''}>ليلي</option></select></div>${vsel(rv.date)}</div>
    <p style="color:var(--muted);font-size:12px;margin:10px 0 0">تواريخ فيها بيانات: ${dates.length?dates.slice(0,10).map(d=>`<a href="#" data-d="${d}">${fmtDate(d)}</a>`).join(' · '):'لسه مفيش'}</p></div>
    ${legacyCard()}
    ${blocks||'<div class="card"><div class="wt-empty">مفيش عربيات متسجلة في التاريخ ده</div></div>'}
    <div class="card"><h2><span class="n">💾</span>حفظ البيانات</h2>
    <p style="margin:0 0 10px;color:var(--muted);font-size:13px">كل البيانات محفوظة على الجهاز ده ومش بتتمسح بتقفيل الوردية. خد نسخة احتياطية من وقت للتاني.</p>
    <div class="wt-actions"><button class="btn ghost" id="export" type="button">⬇ نسخة احتياطية</button><button class="btn ghost" id="import" type="button">⬆ استرجاع نسخة</button><input id="ifile" type="file" accept=".json" hidden></div>
    <div class="wt-actions"><button class="btn danger" id="clear" type="button" ${all.length?'':'disabled'}>🗑 حذف بيانات التاريخ ده</button></div></div>`;
  }
  $('#view').innerHTML=`<div class="wt-screen">${tabs()}${main}</div><div class="wt-print">${pr}</div>`;
  const vf=document.createElement('div');vf.style.cssText='text-align:center;color:#6b7a8d;font-size:11px;margin:4px 0 26px';
  vf.innerHTML='الإصدار <span dir="ltr">2026-12-01 v12</span> · <a href="#" id="upd" style="color:#0aa3e8">تحديث التطبيق</a>';$('#view').appendChild(vf);
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;prev=false;if(tab!=='add')rv.date=head.date;render()});
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{ed=Number(b.dataset.edit);window.scrollTo(0,0);render()});
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('تحذف العربية دي؟')){rows=rows.filter(r=>r.id!=b.dataset.del);save();render()}});
  if(tab==='add'){
    document.querySelectorAll('#plate,#vtype,#e_plate,#e_vtype,#e_vessel,[data-vessel]').forEach(i=>i.addEventListener('input',()=>{const p=i.selectionStart,v=up(i.value);if(v!==i.value){i.value=v;try{i.setSelectionRange(p,p)}catch(e){}}}));
  document.querySelectorAll('[data-vessel]').forEach(i=>i.onchange=()=>{const k=vk(head.date,head.shift);head.vessels[k]=head.vessels[k]||{};head.vessels[k][i.dataset.vessel]=up(i.value.trim());addVName(i.dataset.vessel,i.value.trim());saveHead();render()});
    $('#add').onclick=add;
    $('#kg').onkeydown=e=>{if(e.key==='Enter')add()};$('#note').onkeydown=e=>{if(e.key==='Enter')add()};
    $('#date').onchange=e=>{head.date=e.target.value||defHead().date;saveHead();render()};
    $('#shift').onchange=e=>{head.shift=e.target.value;saveHead();render()};
  }else if(tab==='close'){
    $('#rdate').onchange=e=>{rv.date=e.target.value||head.date;prev=false;render()};
    $('#rshift').onchange=e=>{rv.shift=e.target.value;prev=false;render()};
    if($('#vfilter'))$('#vfilter').onchange=e=>{VF=e.target.value;prev=false;render()};
    if($('#showprev'))$('#showprev').onclick=()=>{prev=true;window.scrollTo(0,0);render()};
    if($('#backprev'))$('#backprev').onclick=()=>{prev=false;render()};
    if($('#doprint'))$('#doprint').onclick=exportPdf;
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{const x=b.dataset.close;if(confirm('تقفل وردية '+SH[x]+' بتاريخ '+fmtDate(rv.date)+'؟ البيانات هتفضل محفوظة بس مش هتقدر تضيف أو تعدل عليها إلا لما تفتحها.')){head.closed[vk(rv.date,x)]=new Date().toISOString();saveHead();render();toast('اتقفلت الوردية 🔒')}});
    document.querySelectorAll('[data-reopen]').forEach(b=>b.onclick=()=>{const x=b.dataset.reopen;if(confirm('تفتح وردية '+SH[x]+' تاني؟')){delete head.closed[vk(rv.date,x)];saveHead();render();toast('اتفتحت الوردية')}});
  }else{
    $('#rdate').onchange=e=>{rv.date=e.target.value||head.date;render()};
    $('#rshift').onchange=e=>{rv.shift=e.target.value;render()};
    if($('#vfilter'))$('#vfilter').onchange=e=>{VF=e.target.value;render()};
    document.querySelectorAll('[data-lapply]').forEach(b=>b.onclick=()=>legacyApply(Number(b.dataset.lapply)));
  document.querySelectorAll('[data-lapply1]').forEach(b=>b.onclick=()=>legacyEach(Number(b.dataset.lapply1)));
    document.querySelectorAll('[data-d]').forEach(a=>a.onclick=e=>{e.preventDefault();rv.date=a.dataset.d;render()});
        $('#export').onclick=()=>{const b=new Blob([JSON.stringify({v:3,unit:'ton',rows,head})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='awzan-backup-'+iso(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();toast('اتحملت النسخة الاحتياطية')};
    $('#import').onclick=()=>$('#ifile').click();
    $('#ifile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!Array.isArray(d.rows))throw 0;if(!confirm('استرجاع النسخة هيستبدل البيانات الحالية. متأكد؟'))return;if(d.head&&d.head.vessels){head.vessels=d.head.vessels;head.closed=d.head.closed||{};head.vlist=d.head.vlist||{};saveHead()}if(d.v===3){rows=d.rows;save();render();toast('اتسترجعت')}else{legacy={rows:d.rows,mode:'import'};render()}}catch(x){toast('الملف مش نسخة صالحة')}})};
    $('#clear').onclick=()=>{if(confirm('هتحذف كل عربيات التاريخ ده نهائي. متأكد؟')&&confirm('تأكيد أخير: الحذف مفيهوش رجوع.')){rows=rows.filter(r=>r.date!==rv.date||(rv.shift!=='all'&&r.shift!==rv.shift));save();render()}};
  }
}
async function pdfBlob(sets,date){
  try{await document.fonts.load('700 26px Cairo');await document.fonts.load('400 26px Cairo')}catch(e){}
  const W=2339,H=1654,M=70,F='Cairo, Tahoma, Arial, sans-serif';
  const fr=[.05,.15,.14,.12,.12,.14,.28],TW=W-2*M;
  const cw=fr.map(f=>f*TW);
  const hd=['#','رقم العربية','نوع السيارة','العميل','نوع البضاعة','الوزن الصافي (طن)','ملاحظات'];
  const pages=[];let cv,c,y;
  const np=()=>{cv=document.createElement('canvas');cv.width=W;cv.height=H;c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);c.direction='rtl';c.fillStyle='#000';c.strokeStyle='#000';c.lineWidth=2;c.textBaseline='middle';pages.push(cv);y=M};
  const xr=i=>{let x=W-M;for(let k=0;k<i;k++)x-=cw[k];return x};
  const wrap=(t,w)=>{c.font='400 25px '+F;const out=[];String(t||'').split('\n').forEach(p=>{let cur='';p.split(/\s+/).filter(Boolean).forEach(wd=>{const n=cur?cur+' '+wd:wd;if(c.measureText(n).width>w&&cur){out.push(cur);cur=wd}else cur=n});out.push(cur)});return out.length?out:['']};
  const cell=(i,top,h,txt,o={})=>{const x=xr(i);if(o.fill){c.fillStyle=o.fill;c.fillRect(x-cw[i],top,cw[i],h);c.fillStyle='#000'}c.strokeRect(x-cw[i],top,cw[i],h);c.font=(o.b?'700 ':'400 ')+(o.sz||26)+'px '+F;if(o.right){c.textAlign='right';c.fillText(txt,x-12,top+h/2)}else{c.textAlign='center';c.fillText(txt,x-cw[i]/2,top+h/2)}};
  const header=()=>{hd.forEach((t,i)=>cell(i,y,56,t,{b:1,fill:'#ddd'}));y+=56};
  for(const o of sets){const groups=build(o.l).filter(g=>g.items.length);
    for(const g of groups){
      np();c.textAlign='center';c.font='700 46px '+F;c.fillText('كشف أوزان البضاعة · '+g.name,W/2,y+30);y+=70;
      const vl=vline(date,o.x,g);c.font='400 27px '+F;c.fillText('سيسكو ترانس · التاريخ: '+fmtDate(date)+' · الوردية: '+SH[o.x]+(vl?' · السفينة: '+vl:''),W/2,y+16);y+=56;
      header();
      g.items.forEach((r,i)=>{
        const nl=wrap(r.note,cw[6]-24),h=Math.max(1,nl.length)*34+22;
        if(y+h>H-M){np();header()}
        const v=[String(i+1),r.plate,r.vtype,r.customer,r.goods,fa(r.t)];
        v.forEach((t,k)=>cell(k,y,h,t));
        cell(6,y,h,'');c.font='400 25px '+F;c.textAlign='right';nl.forEach((t,k)=>c.fillText(t,xr(6)-12,y+11+17+k*34));
        y+=h});
      if(y+60+190>H-M){np()}
      const lw=cw[0]+cw[1]+cw[2]+cw[3]+cw[4];
      c.fillStyle='#eee';c.fillRect(M,y,TW,60);c.fillStyle='#000';
      c.strokeRect(W-M-lw,y,lw,60);c.strokeRect(xr(5)-cw[5],y,cw[5],60);c.strokeRect(xr(6)-cw[6],y,cw[6],60);
      c.font='700 28px '+F;c.textAlign='center';c.fillText('الإجمالي ('+g.items.length+' عربية)',W-M-lw/2,y+30);c.fillText(fa(tsum(g.items))+' طن',xr(5)-cw[5]/2,y+30);
      y+=60+130;c.font='700 30px '+F;c.lineWidth=2;
      const sx=[W-M-TW*.4,M+TW*.0];
      [[W-M,'الموظف: '+USER],[M+TW*.4,'المشرف']].forEach(([x,t])=>{c.beginPath();c.moveTo(x,y);c.lineTo(x-TW*.4,y);c.stroke();c.textAlign='center';c.fillText(t,x-TW*.2,y+30)});
    }}
  if(!pages.length)throw new Error('empty');
  const enc=new TextEncoder(),chunks=[],offs=[];let pos=0;
  const put=d=>{const b=typeof d==='string'?enc.encode(d):d;chunks.push(b);pos+=b.length};
  const obj=(n,fn)=>{offs[n]=pos;put(n+' 0 obj\n');fn();put('\nendobj\n')};
  put('%PDF-1.4\n');
  const N=pages.length;
  obj(1,()=>put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2,()=>put('<</Type/Pages/Count '+N+'/Kids['+pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')+']>>'));
  pages.forEach((p,i)=>{
    const b=atob(p.toDataURL('image/jpeg',0.92).split(',')[1]),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);
    const pid=3+3*i,cid=4+3*i,iid=5+3*i,cs='q 841.89 0 0 595.28 0 0 cm /Im0 Do Q';
    obj(pid,()=>put('<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</Im0 '+iid+' 0 R>>>>/Contents '+cid+' 0 R>>'));
    obj(cid,()=>put('<</Length '+cs.length+'>>\nstream\n'+cs+'\nendstream'));
    obj(iid,()=>{put('<</Type/XObject/Subtype/Image/Width '+W+'/Height '+H+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+u.length+'>>\nstream\n');put(u);put('\nendstream')});
  });
  const xo=pos,tot=3+3*N;
  put('xref\n0 '+tot+'\n0000000000 65535 f \n');
  for(let n=1;n<tot;n++)put(String(offs[n]).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<</Size '+tot+'/Root 1 0 R>>\nstartxref\n'+xo+'\n%%EOF');
  return new Blob(chunks,{type:'application/pdf'});
}
async function exportPdf(){
  const btn=$('#doprint');if(btn){btn.disabled=true;btn.textContent='بجهز ملف الـ PDF...'}
  const sh=rv.shift==='all'?['day','night']:[rv.shift];
  const sets=sh.map(x=>({x,l:vfilt(rows.filter(r=>r.date===rv.date&&r.shift===x))})).filter(o=>o.l.length);
  try{
    const blob=await pdfBlob(sets,rv.date),name='awzan-'+rv.date+'-'+rv.shift+'.pdf',url=URL.createObjectURL(blob);
    window.__lastPdf=blob;
    const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    if(btn){btn.disabled=false;btn.textContent='✔ اعتماد وطباعة'}
    const box=document.createElement('div');box.className='wt-actions';
    box.innerHTML='<a class="btn ghost" id="pdfopen" href="'+url+'" download="'+name+'" target="_blank">⬇ ملف الـ PDF جاهز (اضغط لتحميله تاني)</a>';
    const old=$('#pdfbox');if(old)old.remove();box.id='pdfbox';
    const hostEl=$('#doprint').parentNode;hostEl.parentNode.insertBefore(box,hostEl.nextSibling);
    if(navigator.canShare&&navigator.canShare({files:[new File([blob],name,{type:'application/pdf'})]})){const sb=document.createElement('button');sb.className='btn ghost';sb.type='button';sb.textContent='↗ مشاركة / فتح في واتساب';sb.onclick=()=>navigator.share({files:[new File([blob],name,{type:'application/pdf'})],title:name}).catch(()=>{});box.appendChild(sb)}
    toast('الـ PDF اتحمّل ✓');
  }catch(e){if(btn){btn.disabled=false;btn.textContent='✔ اعتماد وطباعة'}toast('حصلت مشكلة في عمل الـ PDF')}
}
function legacyCard(){
  const L=rows.filter(r=>r.date===rv.date&&r.vessel===undefined&&(rv.shift==='all'||r.shift===rv.shift));
  if(!L.length)return '';
  const combos=[];L.forEach(r=>{if(!combos.some(c=>c.s===r.shift&&c.c===r.customer))combos.push({s:r.shift,c:r.customer})});
  const tm=r=>{const d=new Date(r.id);return isNaN(d)?'':d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:true})};
  return `<div class="card" style="border:2px solid #e0a800"><h2><span class="n">⚠</span>عربيات من غير اسم سفينة محفوظ</h2>
  <p style="margin:0 0 8px;font-size:13px">العربيات دي اتسجلت قبل ما التطبيق يحفظ السفينة لكل عربية، فمش هنخمّن لها سفينة. حدّد السفينة لها هنا (مرتبة بوقت التسجيل)، أو من شاشة تعديل العربية في «مراجعة».</p>
  ${combos.map((o,ix)=>{const l=L.filter(r=>r.shift===o.s&&r.customer===o.c).sort((a,b)=>a.id-b.id);
    return `<div style="border-top:1px solid var(--line);padding:10px 0"><b>وردية ${SH[o.s]} · ${esc(o.c)} · ${l.length} عربية</b>
    <div class="grid" style="margin-top:8px"><div class="field"><label>السفينة الأولى (اللي اتسجلت بيها العربيات الأقدم)</label><input data-lv="a${ix}" list="vn_${esc(o.c)}" autocomplete="off" placeholder="اكتب الاسم"></div>
    <div class="field"><label>السفينة التانية (لو اتغيّرت)</label><input data-lv="b${ix}" list="vn_${esc(o.c)}" autocomplete="off" placeholder="سيبها فاضية لو مفيش"></div></div>
    <div class="field" style="margin-top:8px"><label>أول عربية اتسجلت بالسفينة التانية</label><select data-lv="s${ix}"><option value="">مفيش تغيير (كلها السفينة الأولى)</option>${l.map(r=>`<option value="${r.id}">${tm(r)} · ${esc(r.plate)} · ${fa(r.t)} طن</option>`).join('')}</select></div>
    <div class="wt-actions"><button class="btn gold" data-lapply="${ix}" type="button">تثبيت السفينة للعربيات دي</button></div>
    <div style="margin-top:12px;border-top:1px dashed var(--line);padding-top:10px"><b style="font-size:13px">أو حدّد كل عربية لوحدها</b>
    <div class="wt-tablewrap" style="margin-top:6px"><table class="wt-table"><thead><tr><th>الوقت</th><th>رقم العربية</th><th>ملاحظات</th><th>طن</th><th>اسم السفينة</th></tr></thead><tbody>
    ${l.map(r=>`<tr><td>${tm(r)}</td><td>${esc(r.plate)}</td><td class="wt-note">${esc(r.note||'')}</td><td>${fa(r.t)}</td><td><input data-lv1="${r.id}" list="vn_${esc(o.c)}" autocomplete="off" placeholder="اكتب الاسم" style="min-width:112px"></td></tr>`).join('')}
    </tbody></table></div>
    <div class="wt-actions"><button class="btn gold" data-lapply1="${ix}" type="button">حفظ الأسامي المكتوبة</button></div></div></div>`}).join('')}
  <datalist id="vn_المصريين">${vnames('المصريين').map(n=>`<option value="${esc(n)}">`).join('')}</datalist><datalist id="vn_العز">${vnames('العز').map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>`;
}
function legacyEach(ix){
  const L=rows.filter(r=>r.date===rv.date&&r.vessel===undefined&&(rv.shift==='all'||r.shift===rv.shift));
  const combos=[];L.forEach(r=>{if(!combos.some(c=>c.s===r.shift&&c.c===r.customer))combos.push({s:r.shift,c:r.customer})});
  const o=combos[ix];if(!o)return;
  if(isCl(rv.date,o.s))return toast(CLMSG);
  const l=L.filter(r=>r.shift===o.s&&r.customer===o.c);
  const set=l.map(r=>{const el=document.querySelector('[data-lv1="'+r.id+'"]');return {r,n:up(((el&&el.value)||'').trim())}}).filter(x=>x.n);
  if(!set.length)return toast('اكتب اسم السفينة جنب العربية الأول');
  if(!confirm('هتتسجل السفينة لـ'+set.length+' عربية: '+set.map(x=>esc(x.r.plate)+' → '+x.n).join('، ')+'. تأكيد؟'))return;
  set.forEach(x=>{x.r.vessel=x.n;addVName(o.c,x.n)});save();saveHead();render();toast('اتثبتت السفينة ✓');
}
function legacyApply(ix){
  const L=rows.filter(r=>r.date===rv.date&&r.vessel===undefined&&(rv.shift==='all'||r.shift===rv.shift));
  const combos=[];L.forEach(r=>{if(!combos.some(c=>c.s===r.shift&&c.c===r.customer))combos.push({s:r.shift,c:r.customer})});
  const o=combos[ix];if(!o)return;
  if(isCl(rv.date,o.s))return toast(CLMSG);
  const q=k=>document.querySelector('[data-lv="'+k+ix+'"]').value.trim();
  const a=up(q('a')),b=up(q('b')),sp=q('s');
  if(!a)return toast('اكتب اسم السفينة الأولى');
  if(sp&&!b)return toast('اكتب اسم السفينة التانية');
  const l=L.filter(r=>r.shift===o.s&&r.customer===o.c).sort((x,y)=>x.id-y.id);
  const first=l.filter(r=>!sp||r.id<Number(sp)),second=l.filter(r=>sp&&r.id>=Number(sp));
  if(!confirm('هتتسجل '+first.length+' عربية بسفينة «'+a+'»'+(second.length?' و '+second.length+' عربية بسفينة «'+b+'»':'')+'. تأكيد؟'))return;
  first.forEach(r=>r.vessel=a);second.forEach(r=>r.vessel=b);addVName(o.c,a);if(second.length)addVName(o.c,b);
  save();saveHead();render();toast('اتثبتت السفينة ✓');
}
function add(){
  const v=i=>$('#'+i).value.trim();
  const plate=up(v('plate')),vtype=up(v('vtype')),customer=v('cust'),g=v('goods'),kg=parseFloat(String($('#kg').value).replace(',','.'));
  if(!plate)return toast('اكتب رقم العربية');
  if(!vtype)return toast('اكتب نوع السيارة');
  if(!customer)return toast('اختار العميل');
  if(!g)return toast('اختار نوع البضاعة');
  if(!(kg>0))return toast('اكتب الوزن الصافي');
  if(isCl(head.date,head.shift))return toast(CLMSG);
  rows.push({id:Date.now(),date:head.date,shift:head.shift,plate,vtype,customer,goods:g,t:Math.round(kg*1000)/1000,note:up($('#note').value.trim()),vessel:up((vessels(head.date,head.shift)[customer]||'').trim())});const vk0=vk(head.date,head.shift);const vc=(vessels(head.date,head.shift)[customer]||'').trim();if(vc){head.vessels[vk0]=head.vessels[vk0]||{};head.vessels[vk0][customer]='';saveHead()}
  save();render();
  $('#plate').focus();toast('اتسجلت العربية ✓ جاهز للي بعدها');
}
document.addEventListener('click',e=>{const a=e.target&&e.target.closest?e.target.closest('#upd'):null;if(!a)return;e.preventDefault();
  (async()=>{try{a.textContent='جاري التحديث…';const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}catch(x){}location.reload()})()});
render();
