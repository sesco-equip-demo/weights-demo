const KEY='wt_rows_v2',HK='wt_head_v2';
const $=s=>document.querySelector(s);
const fa=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let rows=[];try{rows=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
const save=()=>localStorage.setItem(KEY,JSON.stringify(rows));
const goods=['يوريا','DAP','سوبر فوسفات','ذرة','قمح','خردة','حاويات'];
const types=['تريلا','قلاب','نصف نقل','سيارة'];
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function defHead(){const d=new Date(),h=d.getHours();if(h<8)d.setDate(d.getDate()-1);return{date:iso(d),shift:(h>=8&&h<20)?'day':'night'}}
let head=defHead();
try{const s=JSON.parse(localStorage.getItem(HK)||'null');if(s&&s.date)head=s}catch(e){}
head.vessels=head.vessels||{};
const saveHead=()=>localStorage.setItem(HK,JSON.stringify(head));
let USER=localStorage.getItem('wt_user')||'';
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
const SH={day:'نهاري',night:'ليلي'};
const CUST=['المصريين','العز'],CAT=['الخشنة','البونص'];
const GROUPS=[];CUST.forEach(c=>CAT.forEach(k=>GROUPS.push({c,k,name:c+' '+k})));
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)}
function fmtDate(d){const [y,m,dd]=d.split('-');return dd+'/'+m+'/'+y}
function uniq(k){return [...new Set(rows.map(r=>r[k]).filter(Boolean))]}
function opts(base,k){return [...new Set([...base,...uniq(k)])].map(x=>`<option value="${esc(x)}">`).join('')}
function render(){
  if(!USER){$('#view').innerHTML=`<div class="card"><h2><span class="n">👤</span>أول مرة بس</h2><div class="field"><label>اسم الموظف</label><input id="uname" autocomplete="off" placeholder="اكتب اسمك"></div><div class="wt-actions"><button class="btn gold" id="usave" type="button">دخول</button></div><p style="color:var(--muted);font-size:12px;margin:10px 0 0">هيتحفظ على الجهاز ده ومش هيسألك تاني.</p></div>`;
    $('#usave').onclick=()=>{const v=$('#uname').value.trim();if(!v)return toast('اكتب اسمك');USER=v;localStorage.setItem('wt_user',v);render()};return}
  const list=rows.filter(r=>r.date===head.date&&r.shift===head.shift);
  const sum=list.reduce((a,r)=>a+r.kg,0);
  const H='<th>#</th><th>رقم العربية</th><th>نوع السيارة</th><th>العميل</th><th>نوع البضاعة</th><th>الوزن الصافي (كجم)</th>';
  const cells=(r,i)=>`<td>${i+1}</td><td>${esc(r.plate)}</td><td>${esc(r.vtype)}</td><td>${esc(r.customer)}</td><td>${esc(r.goods)}</td><td>${fa(r.kg)}</td>`;
  const groups=GROUPS.map(g=>({...g,items:list.filter(r=>r.customer===g.c&&r.goods===g.k)}));
  const other=list.filter(r=>!GROUPS.some(g=>g.c===r.customer&&g.k===r.goods));
  if(other.length)groups.push({name:'أخرى',items:other});
  const gsum=g=>g.items.reduce((a,r)=>a+r.kg,0);
  const screenG=groups.map(g=>`<div class="wt-group"><h3>${esc(g.name)}${g.c&&head.vessels[g.c]?' · '+esc(head.vessels[g.c]):''} <small>${g.items.length} عربية · ${fa(gsum(g)/1000)} طن</small></h3><div style="overflow-x:auto">${g.items.length?`<table class="wt-table"><thead><tr>${H}<th></th></tr></thead><tbody>${g.items.map((r,i)=>`<tr>${cells(r,i)}<td><button class="wt-x" data-del="${r.id}" type="button">✕</button></td></tr>`).join('')}</tbody></table>`:'<div class="wt-empty">فاضي</div>'}</div></div>`).join('');
  const printG=groups.map(g=>`<section class="wt-page"><h2>كشف أوزان البضاعة · ${esc(g.name)}</h2><div class="wt-meta">سيسكو ترانس · التاريخ: ${fmtDate(head.date)} · الوردية: ${SH[head.shift]}${g.c?' · السفينة: '+esc(head.vessels[g.c]||'—'):''}</div>
  <table class="wt-table"><thead><tr>${H}</tr></thead><tbody>${g.items.map((r,i)=>`<tr>${cells(r,i)}</tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="4">الإجمالي (${g.items.length} عربية)</td><td>${fa(gsum(g)/1000)} طن</td><td>${fa(gsum(g))}</td></tr></tfoot></table>
  <div class="wt-sign"><div>الموظف: ${esc(USER)}</div><div>المشرف</div></div></section>`).join('');
  $('#view').innerHTML=`<div class="wt-screen">
  <div class="card"><h2><span class="n">١</span>بيانات التقرير</h2>
    <div class="grid"><div class="field"><label>تاريخ التقرير</label><input id="date" type="date" value="${head.date}"></div>
    <div class="field"><label>الوردية</label><select id="shift"><option value="day" ${head.shift==='day'?'selected':''}>نهاري (٨ص - ٨م)</option><option value="night" ${head.shift==='night'?'selected':''}>ليلي (٨م - ٨ص)</option></select></div></div>
    <div class="grid" style="margin-top:10px">${CUST.map((c,i)=>`<div class="field"><label>اسم سفينة ${c}</label><input data-vessel="${c}" value="${esc(head.vessels[c]||'')}" autocomplete="off" placeholder="اكتب اسم السفينة"></div>`).join('')}</div>
  </div>
  <div class="card"><h2><span class="n">٢</span>تسجيل عربية</h2>
    <div class="grid">
      <div class="field"><label>رقم العربية</label><input id="plate" autocomplete="off" placeholder="مثال: ٣٤٥٦ ن"></div>
      <div class="field"><label>نوع السيارة</label><input id="vtype" list="vl" autocomplete="off" placeholder="مثال: تريلا"><datalist id="vl">${opts(types,'vtype')}</datalist></div>
      <div class="field"><label>العميل</label><select id="cust"><option value="">اختار العميل</option>${CUST.map(c=>`<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label>نوع البضاعة</label><select id="goods"><option value="">اختار النوع</option>${CAT.map(c=>`<option>${c}</option>`).join('')}</select></div>
    </div>
    <div class="grid one" style="margin-top:10px"><div class="field"><label>الوزن الصافي (كجم)</label><input id="kg" type="number" inputmode="decimal" min="0" placeholder="مثال: 28450"></div></div>
    <div class="wt-actions"><button class="btn gold" id="add" type="button">+ إضافة السيارة</button></div>
  </div>
  <div class="card"><h2><span class="n">٣</span>الجداول الأربعة</h2>
    <div class="wt-total"><div class="wt-stat"><b>${list.length}</b><span>عدد العربيات</span></div><div class="wt-stat"><b>${fa(sum/1000)} طن</b><span>إجمالي الصافي (${fa(sum)} كجم)</span></div></div>
    ${screenG}
    <div class="wt-actions"><button class="btn" id="print" type="button" ${list.length?'':'disabled'}>✔ تقفيل الوردية وطباعة الجداول</button></div>
  </div>
  <div class="card"><h2><span class="n">٤</span>حفظ البيانات</h2>
    <p style="margin:0 0 10px;color:var(--muted);font-size:13px">كل البيانات محفوظة على الجهاز ده ومش بتتمسح بتقفيل الوردية. خد نسخة احتياطية من وقت للتاني.</p>
    <div class="wt-actions"><button class="btn ghost" id="export" type="button">⬇ نسخة احتياطية</button><button class="btn ghost" id="import" type="button">⬆ استرجاع نسخة</button><input id="ifile" type="file" accept=".json" hidden></div>
    <div class="wt-actions"><button class="btn danger" id="clear" type="button" ${list.length?'':'disabled'}>🗑 حذف بيانات الوردية دي</button></div>
  </div></div>
  <div class="wt-print">${printG}</div>`;
  document.querySelectorAll('[data-vessel]').forEach(i=>i.onchange=()=>{head.vessels[i.dataset.vessel]=i.value.trim();saveHead();render()});
  $('#add').onclick=add;
  $('#kg').onkeydown=e=>{if(e.key==='Enter')add()};
  $('#date').onchange=e=>{head.date=e.target.value||defHead().date;saveHead();render()};
  $('#shift').onchange=e=>{head.shift=e.target.value;saveHead();render()};
  $('#print').onclick=()=>{if(confirm('تقفيل الوردية وطباعة الجداول الأربعة (عدد العربيات '+list.length+')؟'))window.print()};
  $('#export').onclick=()=>{const b=new Blob([JSON.stringify({rows,head})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='awzan-backup-'+head.date+'.json';document.body.appendChild(a);a.click();a.remove();toast('اتحملت النسخة الاحتياطية')};
  $('#import').onclick=()=>$('#ifile').click();
  $('#ifile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!Array.isArray(d.rows))throw 0;if(!confirm('استرجاع النسخة هيستبدل البيانات الحالية. متأكد؟'))return;rows=d.rows;save();render();toast('اتسترجعت')}catch(x){toast('الملف مش نسخة صالحة')}})};
  $('#clear').onclick=()=>{if(confirm('هتحذف كل عربيات الوردية دي نهائي. متأكد؟')&&confirm('تأكيد أخير: الحذف مفيهوش رجوع.')){rows=rows.filter(r=>!(r.date===head.date&&r.shift===head.shift));save();render()}};
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{rows=rows.filter(r=>r.id!=b.dataset.del);save();render()});
}
function add(){
  const v=i=>$('#'+i).value.trim();
  const plate=v('plate'),vtype=v('vtype'),customer=v('cust'),g=v('goods'),kg=parseFloat($('#kg').value);
  if(!plate)return toast('اكتب رقم العربية');
  if(!vtype)return toast('اكتب نوع السيارة');
  if(!customer)return toast('اكتب اسم العميل');
  if(!g)return toast('اكتب نوع البضاعة');
  if(!(kg>0))return toast('اكتب الوزن الصافي');
  rows.push({id:Date.now(),date:head.date,shift:head.shift,plate,vtype,customer,goods:g,kg});save();render();
  $('#plate').focus();toast('اتسجلت العربية ✓ جاهز للي بعدها');
}
render();
