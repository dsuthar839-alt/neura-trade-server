const express=require('express');
const path=require('path');
const https=require('https');
const app=express();
app.use(express.json());
app.use((req,res,next)=>{res.setHeader('Access-Control-Allow-Origin','*');next()});
let lastLogin=null;
app.get('/',(req,res)=>res.json({name:'Neura Trade AI Server',status:'jaga hua hai',paperOnly:true,liveTrade:false,message:'Server chalu hai, app ke liye /app kholo',lastLogin}));
app.get('/status',(req,res)=>res.json({name:'Neura Trade AI Server',status:'jaga hua hai',paperOnly:true,liveTrade:false,lastLogin}));
app.get('/app',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));

const SYMBOLS={NIFTY:'^NSEI',BANKNIFTY:'^NSEBANK',TCS:'TCS.NS',SBIN:'SBIN.NS',RELIANCE:'RELIANCE.NS',INFY:'INFY.NS',HDFCBANK:'HDFCBANK.NS'};
function getJSON(host,path){return new Promise((resolve,reject)=>{
  https.get({host,path,timeout:15000,headers:{'User-Agent':'Mozilla/5.0','Accept':'application/json'}},res=>{
    let t='';res.on('data',c=>t+=c);res.on('end',()=>{try{resolve(JSON.parse(t))}catch(e){reject(e)}});
  }).on('error',reject).on('timeout',function(){this.destroy(new Error('time out'))});
})}
app.get('/price',async(req,res)=>{
  const name=String(req.query.symbol||'NIFTY').toUpperCase();
  const sym=SYMBOLS[name]||name;
  try{
    const d=await getJSON('query1.finance.yahoo.com','/v8/finance/chart/'+encodeURIComponent(sym)+'?interval=1m&range=1d');
    const r=d.chart.result[0],m=r.meta;
    const closes=(r.indicators.quote[0].close||[]).filter(x=>x!=null);
    res.json({ok:true,symbol:name,price:m.regularMarketPrice,prevClose:m.chartPreviousClose,
      change:+(m.regularMarketPrice-m.chartPreviousClose).toFixed(2),
      changePct:+(((m.regularMarketPrice-m.chartPreviousClose)/m.chartPreviousClose)*100).toFixed(2),
      dayHigh:m.regularMarketDayHigh,dayLow:m.regularMarketDayLow,
      lastCandles:closes.slice(-30),time:new Date().toISOString(),paperOnly:true,liveTrade:false});
  }catch(e){res.json({ok:false,symbol:name,message:'Price nahi aaya: '+e.message})}
});
app.get('/prices',async(req,res)=>{
  const names=Object.keys(SYMBOLS);const out={};
  for(const n of names){try{
    const d=await getJSON('query1.finance.yahoo.com','/v8/finance/chart/'+encodeURIComponent(SYMBOLS[n])+'?interval=1m&range=1d');
    const m=d.chart.result[0].meta;
    out[n]={price:m.regularMarketPrice,changePct:+(((m.regularMarketPrice-m.chartPreviousClose)/m.chartPreviousClose)*100).toFixed(2)};
  }catch(e){out[n]={error:e.message}}}
  res.json({ok:true,prices:out,time:new Date().toISOString(),paperOnly:true,liveTrade:false});
});

app.get('/health',(req,res)=>res.json({ok:true,paperOnly:true,liveTrade:false}));
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log('Neura server chalu hai port '+PORT));
