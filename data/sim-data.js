// 全部為虛構模擬資料，僅供系統展示。
const SIM = {
  perspectives: [
    { name: '永續營運', color: '#3b82f6' }, { name: '通路技術', color: '#65a30d' },
    { name: '循環機制', color: '#ea8a2f' }, { name: '顧客價值', color: '#dc4c4c' }],
  criteria: ['智慧庫存管理','配送能源效率','需求預測彈性','物流資料串接','智慧分析排程','通路系統整合',
             '呆料再製利用','包裝減量規劃','逆物流合作鏈','顧客信任滿意','綠色機制認同','服務品質提升'],
  direct: [
    [0,2,3,1,1,1,3,1,1,2,1,3],
    [1,0,1,0,1,0,0,1,2,1,2,2],
    [4,2,0,1,2,1,2,1,1,2,1,3],
    [3,2,3,0,4,3,2,1,3,1,0,2],
    [3,4,3,1,0,2,2,1,3,1,1,3],
    [3,1,2,4,2,0,1,0,2,2,1,3],
    [2,0,0,0,0,0,0,2,2,1,3,0],
    [0,2,0,0,0,0,1,0,2,1,3,0],
    [2,3,0,2,2,1,3,3,0,1,2,1],
    [0,0,1,1,0,1,0,0,0,0,3,2],
    [0,0,0,0,0,0,2,2,2,2,0,1],
    [0,0,1,0,0,1,0,0,0,4,2,0]],
  // ABC 作業：資料整備、系統導入、人工覆核、維運（動因量 × 費率）
  abcRates: [1200, 1500, 800, 1000],
  // performance 欄順序同 criteria，1–10 愈高愈好
  alternatives: [
    { name:'AI 自動補貨', icon:'📦', desc:'預測需求、建議訂購量與安全庫存', drivers:[200,250,100,150], hours:200, capacity:0,  energy:1200, waste:8,  governance:82, performance:[9,5,9,7,8,6,5,3,3,6,4,7] },
    { name:'再流通交換',  icon:'🔁', desc:'呆滯品媒合下游、再製與公益單位',   drivers:[220,300,150,180], hours:240, capacity:30, energy:900,  waste:10, governance:70, performance:[6,4,4,6,5,5,9,6,7,6,9,5] },
    { name:'AI 動態定價', icon:'🏷️', desc:'依效期與銷售速度建議折扣',         drivers:[180,200,150,120], hours:160, capacity:0,  energy:1500, waste:9,  governance:75, performance:[8,3,7,5,7,6,7,3,2,5,6,6] },
    { name:'智慧倉儲共享',icon:'🏬', desc:'多家共用倉位與揀貨排程',           drivers:[300,700,200,350], hours:420, capacity:40, energy:1800, waste:3,  governance:68, performance:[8,8,6,9,8,8,4,5,6,6,5,7] },
    { name:'逆物流排程',  icon:'🚚', desc:'回程載運退貨、回收物與循環箱',     drivers:[350,550,180,320], hours:360, capacity:60, energy:1100, waste:4,  governance:80, performance:[5,9,5,8,9,6,7,7,10,6,7,7] },
    { name:'循環包裝共享平台', icon:'♻️', desc:'循環箱出租、掃碼追蹤與歸還預測', drivers:[400,700,200,450], hours:380, capacity:50, energy:700, waste:6, governance:72, performance:[4,7,4,7,6,5,7,10,9,7,10,6] }],
  requires: [[5, 4]],                 // 循環包裝需搭配逆物流排程
  overlap: [[0, 2, 3], [1, 2, 3]],    // 減廢重疊量（公噸），避免重複計算
  enterprises: [
    { name:'甲｜區域零售連鎖', budget:300, hours:800,  capacity:100, energy:4500, waste:14, benefit:1.4, gov:65, max:3 },
    { name:'乙｜批發配銷商',   budget:450, hours:1100, capacity:160, energy:6000, waste:20, benefit:1.7, gov:65, max:4 },
    { name:'丙｜社區商店聯盟', budget:150, hours:420,  capacity:40,  energy:3000, waste:10, benefit:0.4, gov:70, max:2 }]
};
