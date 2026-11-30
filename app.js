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
const saveHead=()=>localStorage.setItem(HK,JSON.stringify(head));
const SH={day:'نهاري',night:'ليلي'};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)}
function fmtDate(d){const [y,m,dd]=d.split('-');return dd+'/'+m+'/'+y}
function uniq(k){return [...new Set(rows.map(r=>r[k]).filter(Boolean))]}
function opts(base,k){return [...new Set([...base,...uniq(k)])].map(x=>`<option value="${esc(x)}">`).join('')}
function render(){
  const list=rows.filter(r=>r.date===head.date&&r.shift===head.shift);
  const sum=list.reduce((a,r)=>a+r.kg,0);
  const by={};list.forEach(r=>by[r.goods]=(by[r.goods]||0)+r.kg);
  const cells=(r,i)=>`<td>${i+1}</td><td>${esc(r.plate)}</td><td>${esc(r.vtype)}</td><td>${esc(r.customer)}</td><td>${esc(r.goods)}</td><td>${fa(r.kg)}</td>`;
  const body=list.map((r,i)=>`<tr>${cells(r,i)}<td class="wt-noprint"><button class="wt-x" data-del="${r.id}" type="button">✕</button></td></tr>`).join('');
  const printBody=list.map((r,i)=>`<tr>${cells(r,i)}</tr>`).join('');
  const sub=Object.entries(by).map(([g,k])=>`<tr><td colspan="4"></td><td>${esc(g)}</td><td>${fa(k)}</td></tr>`).join('');
  const H='<th>#</th><th>رقم العربية</th><th>نوع السيارة</th><th>العميل</th><th>نوع البضاعة</th><th>الوزن الصافي (كجم)</th>';
  $('#view').innerHTML=`<div class="wt-screen">
  <div class="card"><h2><span class="n">١</span>بيانات التقرير</h2>
    <div class="grid"><div class="field"><label>تاريخ التقرير</label><input id="date" type="date" value="${head.date}"></div>
    <div class="field"><label>الوردية</label><select id="shift"><option value="day" ${head.shift==='day'?'selected':''}>نهاري (٨ص - ٨م)</option><option value="night" ${head.shift==='night'?'selected':''}>ليلي (٨م - ٨ص)</option></select></div></div>
  </div>
  <div class="card"><h2><span class="n">٢</span>تسجيل عربية</h2>
    <div class="grid">
      <div class="field"><label>رقم العربية</label><input id="plate" autocomplete="off" placeholder="مثال: ٣٤٥٦ ن"></div>
      <div class="field"><label>نوع السيارة</label><input id="vtype" list="vl" autocomplete="off" placeholder="مثال: تريلا"><datalist id="vl">${opts(types,'vtype')}</datalist></div>
      <div class="field"><label>العميل</label><input id="cust" list="cl" autocomplete="off" placeholder="اسم العميل"><datalist id="cl">${opts([],'customer')}</datalist></div>
      <div class="field"><label>نوع البضاعة</label><input id="goods" list="gl" autocomplete="off" placeholder="اكتب أو اختار"><datalist id="gl">${opts(goods,'goods')}</datalist></div>
    </div>
    <div class="grid one" style="margin-top:10px"><div class="field"><label>الوزن الصافي (كجم)</label><input id="kg" type="number" inputmode="decimal" min="0" placeholder="مثال: 28450"></div></div>
    <div class="wt-actions"><button class="btn gold" id="add" type="button">+ إضافة السيارة</button></div>
  </div>
  <div class="card"><h2><span class="n">٣</span>الجدول</h2>
    <div class="wt-total"><div class="wt-stat"><b>${list.length}</b><span>عدد العربيات</span></div><div class="wt-stat"><b>${fa(sum/1000)} طن</b><span>إجمالي الصافي (${fa(sum)} كجم)</span></div></div>
    <div style="overflow-x:auto;margin-top:12px">
    ${list.length?`<table class="wt-table"><thead><tr>${H}<th></th></tr></thead><tbody>${body}</tbody></table>`:'<div class="wt-empty">لسه مفيش عربيات في الوردية دي</div>'}
    </div>
    <div class="wt-actions"><button class="btn" id="print" type="button" ${list.length?'':'disabled'}>✔ تقفيل الوردية وطباعة الجدول</button><button class="btn danger" id="clear" type="button" ${list.length?'':'disabled'}>مسح الوردية</button></div>
  </div></div>
  <div class="wt-print"><h2>كشف أوزان البضاعة</h2><div class="wt-meta">سيسكو ترانس · التاريخ: ${fmtDate(head.date)} · الوردية: ${SH[head.shift]}</div>
  <table class="wt-table"><thead><tr>${H}</tr></thead><tbody>${printBody}</tbody>
  <tfoot>${sub}<tr><td colspan="4">الإجمالي (${list.length} عربية)</td><td>${fa(sum/1000)} طن</td><td>${fa(sum)}</td></tr></tfoot></table>
  <div class="wt-sign"><div>الموظف</div><div>المشرف</div></div></div>`;
  $('#add').onclick=add;
  $('#kg').onkeydown=e=>{if(e.key==='Enter')add()};
  $('#date').onchange=e=>{head.date=e.target.value||defHead().date;saveHead();render()};
  $('#shift').onchange=e=>{head.shift=e.target.value;saveHead();render()};
  $('#print').onclick=()=>{if(confirm('تقفيل الوردية وطباعة جدول كل العربيات ('+list.length+')؟'))window.print()};
  $('#clear').onclick=()=>{if(confirm('مسح كل عربيات الوردية دي؟')){rows=rows.filter(r=>!(r.date===head.date&&r.shift===head.shift));save();render()}};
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
