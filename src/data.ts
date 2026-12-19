export const quotes=[
 ['USD/CNY',7.2531,0.32,'us','cn'],
 ['EUR/USD',1.0845,-0.15,'eu','us'],
 ['USD/JPY',149.32,0.58,'us','jp'],
 ['GBP/USD',1.2698,0.21,'gb','us'],
 ['USD/HKD',7.7784,-0.04,'us','hk'],
 ['AUD/USD',0.6412,-0.34,'au','us']
] as const
export const stories=[
 {type:'Market insight',tag:'FX',time:'9:00 AM',title:'USD/CNY climbs to a 30-day high',body:'The pair rose 0.32% to 7.2531, marking its third consecutive daily gain and the highest close in the past 30 trading days.',source:'FX spot rates',answer:'USD/CNY gained 0.32% in the latest session. The three-day move took it above the previous peak of 7.2410. The price series alone cannot establish the cause.'},
 {type:'Internal research',tag:'Collateral',time:'8:45 AM',title:'Collateral balances shift toward cash',body:'Cash now accounts for 64% of posted collateral, up from 58% last month. The shift is concentrated in agreements with longer margin periods.',source:'Collateral review · Risk Research',answer:'Cash rose by 6 percentage points. Of the $250M total posted, $160M is cash, $65M is government bonds and $25M is other eligible collateral.'},
 {type:'Market news',tag:'Rates',time:'8:15 AM',title:'Treasury yields ease ahead of the Fed meeting',body:'The US 10-year yield fell 5 basis points to 4.21% as investors awaited the next policy announcement.',source:'Markets Daily · RSS',answer:'The 10-year yield fell from 4.26% to 4.21%. The 2-year yield was 4.36%, leaving the 2s10s spread at −15 bp.'},
 {type:'Risk insight',tag:'MPOR',time:'8:00 AM',title:'12 agreements exceed a 10-day MPOR',body:'Nearly a quarter of the 50 active agreements have a margin period of risk longer than 10 business days.',source:'Agreement register',answer:'12 of 50 agreements (24%) exceed the threshold. Eight have a 15-day MPOR and four have a 20-day MPOR. Exactly 10 days is excluded.'}
]
export const series=[7.158,7.163,7.151,7.167,7.171,7.165,7.182,7.193,7.184,7.19,7.178,7.166,7.172,7.168,7.189,7.202,7.196,7.213,7.205,7.218,7.241,7.228,7.232,7.215,7.204,7.21,7.201,7.218,7.23,7.2531]
export const date=(i:number)=>new Date(Date.UTC(2026,11,18-29+i-2*Math.floor((29-i)/5))).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
export const toggle=<T,>(a:T[],v:T)=>a.includes(v)?a.filter(x=>x!==v):[...a,v]
