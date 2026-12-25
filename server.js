const express=require('express');
const path=require('path');
const crypto=require('crypto');
const app=express();
app.use(express.json());
app.use((req,res,next)=>{res.setHeader('Access-Control-Allow-Origin','*');next()});
let lastLogin=null,lastResult='Angel login test baki hai';
const env=(...names)=>{for(const n of names){if(process.env[n])return process.env[n]}return ''};
function totp(secret){
  const clean=secret.replace(/[\s-]/g,'').toUpperCase();
  const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';
  for(const c of clean){const v=chars.indexOf(c);if(v<0)continue;bits+=v.toString(2).padStart(5,'0')}
  const bytes=[];for(let i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));
  const counter=Math.floor(Date.now()/1000/30);
  const buf=Buffer.alloc(8);buf.writeBigUInt64BE(BigInt(counter));
  const h=crypto.createHmac('sha1',Buffer.from(bytes)).update(buf).digest();
  const o=h[h.length-1]&15;
  const code=((h[o]&127)<<24|(h[o+1]&255)<<16|(h[o+2]&255)<<8|(h[o+3]&255))%1000000;
  return String(code).padStart(6,'0');
}
async function angelTest(){
  const apiKey=env('ANGEL_API_KEY','ANGEL_KEY','API_KEY');
  const client=env('ANGEL_CLIENT_CODE','ANGEL_CLIENT_ID','ANGEL_CLIENT','ANGEL_ID','CLIENT_CODE');
  const pin=env('ANGEL_PIN','ANGEL_PASSWORD','ANGEL_MPIN','PIN');
  const secret=env('ANGEL_TOTP_SECRET','ANGEL_TOTP','TOTP_SECRET','ANGEL_SECRET');
  const missing=[];if(!apiKey)missing.push('API Key');if(!client)missing.push('Client Code');if(!pin)missing.push('PIN');if(!secret)missing.push('TOTP Secret');
  if(missing.length)return{ok:false,message:'Render me ye nahi mila: '+missing.join(', ')};
  try{
    const r=await fetch('https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword',{
      method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json','X-UserType':'USER','X-SourceID':'WEB','X-ClientLocalIP':'127.0.0.1','X-ClientPublicIP':'127.0.0.1','X-MACAddress':'00:00:00:00:00:00','X-PrivateKey':apiKey},
      body:JSON.stringify({clientcode:client,password:pin,totp:totp(secret)})
    });
    const d=await r.json().catch(()=>({}));
    if(d.status&&d.data&&d.data.jwtToken){lastLogin=new Date().toISOString();lastResult='Angel login ho gaya';return{ok:true,message:'Angel login ho gaya ✓ Paper trade ke liye taiyar hai. Live trade OFF hai.'}}
    lastResult='Angel login nahi hua: '+(d.message||('jawab code '+r.status));
    return{ok:false,message:lastResult};
  }catch(e){lastResult='Angel tak pahuncha nahi: '+e.message;return{ok:false,message:lastResult}}
}
app.get('/',(req,res)=>res.json({name:'Neura Trade AI Server',status:'jaga hua hai',paperOnly:true,liveTrade:false,message:lastResult,lastLogin}));
app.get('/status',(req,res)=>res.json({status:'jaga hua hai',paperOnly:true,liveTrade:false,message:lastResult,lastLogin}));
app.get('/angel-test',async(req,res)=>{const r=await angelTest();res.json({paperOnly:true,liveTrade:false,...r,lastLogin})});
app.get('/app',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.get('/health',(req,res)=>res.json({ok:true,paperOnly:true,liveTrade:false}));
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log('Neura server chalu hai port '+PORT));
