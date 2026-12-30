const $ = id => document.getElementById(id);
const CONTROLS = [['budget','ABC 預算上限','萬元',50,600,10],['hours','導入時數目標','小時',100,2000,20],['capacity','物流運能上限','趟／月',0,250,10],
  ['energy','AI 耗能上限','kWh／年',500,8000,100],['waste','減廢目標','公噸／年',0,40,1],['benefit','效益目標','分',0,4,0.1],['gov','治理最低分數','分',50,90,1],['max','最多導入數量','項',1,6,1]];
const FIELDS = ['hours','capacity','energy','waste','governance'];
const f = (x, d = 1) => +x.toFixed(d);
let ent = 0, lim = {}, result;
const log = [];
function choose(i) { ent = i; lim = { ...SIM.enterprises[i] }; delete lim.name; CONTROLS.forEach(([k]) => $(k).value = lim[k]); render(); }
function render() {
  CONTROLS.forEach(([k]) => { lim[k] = Number($(k).value); $(k + '-v').textContent = lim[k]; });
  [...$('ents').children].forEach((c, i) => c.classList.toggle('on', i === ent));
  result = Core.run(SIM, lim);
  const { plan, vk, dm } = result, A = SIM.alternatives;
  const chosen = plan ? A.filter((_, k) => plan.x[k]) : [];
  const gaps = !plan ? [] : [plan.dev.benefit > 1e-9 && `效益差 ${f(plan.dev.benefit, 2)}`, plan.dev.waste > 1e-9 && `減廢差 ${f(plan.dev.waste)} 公噸`, plan.dev.hours > 0 && `工時超出 ${plan.dev.hours} 小時`].filter(Boolean);
  $('summary').innerHTML = `<div class="hero ${chosen.length ? '' : 'bad'}"><small>${SIM.enterprises[ent].name}　建議組合</small><div class="big">${chosen.map(a => a.icon + ' ' + a.name).join(' ＋ ') || '目前條件下不建議導入'}</div>` +
    `<div>${!chosen.length ? '請放寬預算、運能、耗能或治理門檻。' : gaps.length ? '⚠️ 尚未達成：' + gaps.join('、') : '✅ 效益、減廢與工時目標均達成'}</div></div><br>`;
  $('kpis').innerHTML = !plan ? '' : [['投入成本', plan.cost, lim.budget, '萬元'], ['導入時數', plan.hours, lim.hours, '小時'], ['物流運能', plan.capacity, lim.capacity, '趟／月'], ['AI 耗能', plan.energy, lim.energy, 'kWh'], ['減廢量', plan.waste, lim.waste, '公噸'], ['效益', plan.benefit, lim.benefit, '分']]
    .map(([n, v, m, u]) => `<div class="card"><small>${n}（${n === '減廢量' || n === '效益' ? '目標' : '上限'} ${m}）</small><div class="big">${f(v, 2)} <small>${u}</small></div><div class="bar"><i class="${(n === '減廢量' || n === '效益' ? v < m : v > m) ? 'warn' : ''}" style="width:${m ? Math.min(100, v / m * 100) : 0}%"></i></div></div>`).join('');
  $('cards').innerHTML = A.map((a, k) => {
    const on = plan && plan.x[k];
    let why = '建議導入';
    if (!on) { const x = plan ? [...plan.x] : A.map(() => 0); x[k] = 1; why = Core.violations(SIM, x, Core.totals(SIM, x, vk.Q), lim).join('、') || '加入後對目標沒有額外幫助'; }
    return `<div class="card ${on ? 'sel' : ''}"><div class="big">${a.icon}</div><b>${a.name}</b><br><small>${a.desc}</small><p><small>成本 ${f(Core.abcCost(a, SIM.abcRates))} 萬｜${a.hours} 小時｜排名 ${vk.order.indexOf(k) + 1}</small></p><span class="tag">${why}</span></div>`; }).join('');
  radar(chosen);
  const order = [...chosen].sort((a, b) => a.hours - b.hours);
  // 搭配模式須先導入
  SIM.requires.forEach(([a, b]) => { const i = order.indexOf(A[a]), j = order.indexOf(A[b]); if (i >= 0 && j > i) { order.splice(j, 1); order.splice(i, 0, A[b]); } });
  $('roadmap').innerHTML = order.map((a, i) => `<div class="card"><b>第 ${i + 1} 步　${a.icon} ${a.name}</b><br><small>${a.desc}。先用一個門市或路線試行，由人員覆核 AI 建議，確認成效後再擴大。</small></div><br>`).join('') || '<div class="card">尚無建議方案。</div>';
  $('rank').innerHTML = '<table><tr><th>模式</th><th>S</th><th>R</th><th>Q</th><th>排名</th></tr>' + vk.order.map((k, i) => `<tr><td>${A[k].name}</td><td>${vk.S[k].toFixed(3)}</td><td>${vk.R[k].toFixed(3)}</td><td>${vk.Q[k].toFixed(3)}</td><td>${i + 1}</td></tr>`).join('') +
    `</table><p><small>可接受利益條件：${vk.advantage ? '成立' : '不成立'}　決策穩定度條件：${vk.stable ? '成立' : '不成立'}${vk.advantage && vk.stable ? '' : '（第一名不宜視為唯一最佳解）'}</small></p>`;
  $('crit').innerHTML = '<table><tr><th>準則</th><th>觀點</th><th>權重</th><th>D+R</th><th>D−R</th></tr>' + SIM.criteria.map((c, i) => `<tr><td>${c}</td><td>${SIM.perspectives[i / 3 | 0].name}</td><td>${dm.w[i].toFixed(3)}</td><td>${dm.prominence[i].toFixed(2)}</td><td>${dm.relation[i].toFixed(2)}</td></tr>`).join('') + '</table>';
}
function radar(chosen) {
  const score = list => SIM.perspectives.map((_, p) => list.length ? list.reduce((s, a) => s + (a.performance[p*3] + a.performance[p*3+1] + a.performance[p*3+2]) / 3, 0) / list.length : 0);
  const pt = (i, v) => { const r = v * 11, t = Math.PI / 2 * i - Math.PI / 2; return `${200 + r * Math.cos(t)},${140 + r * Math.sin(t)}`; };
  const poly = (s, c, fill) => `<polygon points="${s.map((v, i) => pt(i, v)).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
  const labels = [[200,18],[355,144],[200,272],[45,144]];
  $('radar').innerHTML = `<svg viewBox="0 0 400 285" width="100%" style="max-width:460px">${[2.5,5,7.5,10].map(v => poly([v,v,v,v], '#dbe4ee', 'none')).join('')}${poly(score(SIM.alternatives), '#94a3b8', 'none')}${poly(score(chosen), '#0f9d8a', '#0f9d8a33')}${SIM.perspectives.map((p, i) => `<text x="${labels[i][0]}" y="${labels[i][1]}" text-anchor="middle" font-size="14" font-weight="bold" fill="${p.color}">${p.name}</text>`).join('')}</svg><br><small>綠色：建議組合平均　灰色：六模式平均（滿分 10）</small>`;
}
function tab(id) { document.querySelectorAll('main section').forEach(s => s.hidden = s.id !== id); document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === id)); scrollTo(0, 0); }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
function toCSV() { return '\ufeffname,' + FIELDS.join(',') + '\n' + SIM.alternatives.map(a => [a.name, ...FIELDS.map(k => a[k])].join(',')).join('\n'); }
function fromCSV(text) {
  const [head, ...rows] = text.replace(/^\ufeff/, '').trim().split(/\r?\n/).map(l => l.split(',').map(s => s.trim()));
  if (head.join() !== ['name', ...FIELDS].join()) throw new Error('欄位與範本不符');
  const updates = rows.map(([name, ...vals]) => {
    const a = SIM.alternatives.find(x => x.name === name);
    if (!a || vals.length !== FIELDS.length || vals.some(v => v === '' || !(Number(v) >= 0))) throw new Error('資料列有誤：' + name.slice(0, 20));
    return [a, vals.map(Number)]; });
  updates.forEach(([a, vals]) => FIELDS.forEach((k, i) => a[k] = vals[i]));
  return updates.length;
}
function review(decision) {
  log.push({ time: new Date().toLocaleString('zh-TW'), decision, enterprise: SIM.enterprises[ent].name, limits: { ...lim }, selected: SIM.alternatives.filter((_, k) => result.plan && result.plan.x[k]).map(a => a.name) });
  const l = log[log.length - 1], li = document.createElement('li'); li.textContent = `${l.time}　${l.decision}　${l.selected.join('、') || '（無）'}`; $('log').appendChild(li);
}
$('ents').innerHTML = SIM.enterprises.map(e => `<button class="card pick"><b>${e.name}</b><br><small>預算 ${e.budget} 萬｜運能 ${e.capacity} 趟</small></button>`).join('');
[...$('ents').children].forEach((c, i) => c.onclick = () => choose(i));
$('sliders').innerHTML = CONTROLS.map(([k, n, u, min, max, step]) => `<div class="card"><label for="${k}">${n}<b><span id="${k}-v"></span> ${u}</b></label><input type="range" id="${k}" min="${min}" max="${max}" step="${step}"></div>`).join('');
CONTROLS.forEach(([k]) => $(k).oninput = render);
document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => tab(b.dataset.go));
$('tpl').onclick = () => download('template.csv', toCSV(), 'text/csv');
$('csv').onchange = async e => { try { const n = fromCSV(await e.target.files[0].text()); render(); $('msg').textContent = `已匯入 ${n} 筆`; } catch (err) { $('msg').textContent = '匯入失敗：' + err.message; } e.target.value = ''; };
$('ok').onclick = () => review('核准'); $('no').onclick = () => review('退回');
$('exp').onclick = () => download('review-log.json', JSON.stringify(log, null, 2), 'application/json');
choose(0);
if (location.hash) tab(location.hash.slice(1));
