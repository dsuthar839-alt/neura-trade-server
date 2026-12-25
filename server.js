
const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());
app.use((req,res,next)=>{res.header('Access-Control-Allow-Origin','*');res.header('Access-Control-Allow-Headers','*');next();});

// ===== Paper Trade Only - Live Order Band Hai =====
const LIVE_TRADE = false;
let state = { on:false, lastLogin:null, loginOk:false, message:'Server chalu hai, Angel login test baki hai', trades:[] };

function totp(secret){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits=''; secret=secret.replace(/\s/g,'').toUpperCase();
  for(const c of secret){ const v=alphabet.indexOf(c); if(v>=0) bits+=v.toString(2).padStart(5,'0'); }
  const bytes=[]; for(let i=0;i+8<=bits.length;i+=8) bytes.push(parseInt(bits.slice(i,i+8),2));
  const counter=Math.floor(Date.now()/1000/30);
  const buf=Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(counter));
  const h=crypto.createHmac('sha1',Buffer.from(bytes)).update(buf).digest();
  const o=h[h.length-1]&15;
  const code=((h[o]&127)<<24|(h[o+1]&255)<<16|(h[o+2]&255)<<8|(h[o+3]&255))%1000000;
  return String(code).padStart(6,'0');
}

async function angelLogin(){
  const {ANGEL_API_KEY, ANGEL_CLIENT_CODE, ANGEL_PIN, ANGEL_TOTP_SECRET} = process.env;
  if(!ANGEL_API_KEY||!ANGEL_CLIENT_CODE||!ANGEL_PIN||!ANGEL_TOTP_SECRET){
    state.message='Render me 4 cheezein dalni baki hai: API Key, Client Code, PIN, TOTP Secret';
    return null;
  }
  const r = await fetch('https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword',{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json','X-UserType':'USER','X-SourceID':'WEB','X-ClientLocalIP':'127.0.0.1','X-ClientPublicIP':'127.0.0.1','X-MACAddress':'00:00:00:00:00:00','X-PrivateKey':ANGEL_API_KEY},
    body:JSON.stringify({clientcode:ANGEL_CLIENT_CODE,password:ANGEL_PIN,totp:totp(ANGEL_TOTP_SECRET)})
  });
  const j = await r.json();
  if(j.status && j.data && j.data.jwtToken){
    state.loginOk=true; state.lastLogin=new Date().toISOString();
    state.message='Angel login ho gaya ✓ Paper mode hai, live order band hai';
    return j.data.jwtToken;
  }
  state.loginOk=false; state.message='Angel login fail: '+(j.message||'galat detail');
  return null;
}

app.get('/',(req,res)=>res.json({name:'Neura Trade AI Server',status:'jaga hua hai',paperOnly:true,liveTrade:LIVE_TRADE,message:state.message,lastLogin:state.lastLogin}));
app.get('/ping',(req,res)=>res.send('pong - server jaga hai'));
app.get('/status',(req,res)=>res.json(state));
app.post('/angel-login-test',async(req,res)=>{ await angelLogin(); res.json({loginOk:state.loginOk,message:state.message,lastLogin:state.lastLogin}); });
app.post('/on',(req,res)=>{state.on=true;res.json({on:true,message:'System ON - Paper Trade Only'});});
app.post('/off',(req,res)=>{state.on=false;res.json({on:false,message:'System OFF'});});

const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log('Neura server chal raha hai port '+PORT));
