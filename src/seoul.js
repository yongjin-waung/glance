import {scene,atmosphere} from './weather.js';
var paint=function(){}, obs=null;
try {paint=atmosphere(document.getElementById("sky"));} catch(e){}
function minutes(iso){
 return Number(iso.slice(11,13))*60+Number(iso.slice(14,16));
}
function background(t){
 if(!obs||Date.now()-obs.at>3600000){paint("");return;}
 paint(scene(obs.code,t.getUTCHours()*60+t.getUTCMinutes(),obs.rise,obs.set));
}
var el = function (id) {
    return document.getElementById(id);
  },
  two = function (n) {
    return ("0" + n).slice(-2);
  },
  active=false, updated=0, last="", busy=false;
function clock(){
 var t=new Date(Date.now()+32400000), h=t.getUTCHours(), day=t.toISOString().slice(0,10);
 if(el("period").textContent!==(h<12?"오전":"오후"))el("period").textContent=h<12?"오전":"오후";
 if(el("clock").textContent!==((h%12||12)+":"+two(t.getUTCMinutes())))el("clock").textContent=(h%12||12)+":"+two(t.getUTCMinutes());
 if(last!==day){
 obs=null; last=day; updated=0; for(var i=0;i<2;i++)el("sky"+i).textContent=el("low"+i).textContent=el("high"+i).textContent="–";
 }
 background(t);
}
function refresh(){
 if(busy)return;
 busy=true;
 var day=last,x=new XMLHttpRequest();
 x.open("GET","https://api.open-meteo.com/v1/forecast?latitude=37.5744&longitude=127.0396&current=weather_code&daily=sunrise,sunset,weather_code,temperature_2m_min,temperature_2m_max&timezone=Asia%2FSeoul&forecast_days=2");
 x.timeout=15000;
 x.onloadend=function(){
 busy=false;
 if(last!==day)return;
 updated=Date.now()-540000;
 if(x.status!==200)return;
 try{
 var data=JSON.parse(x.responseText),d=data.daily;
 if(d.time[0]!==day||d.time[1]!==new Date(Date.parse(day+"T00:00:00Z")+86400000).toISOString().slice(0,10))return;
 for(var i=0;i<2;i++){
 var l=d.temperature_2m_min[i],h=d.temperature_2m_max[i],c=d.weather_code[i];
 if(typeof l!=="number"||typeof h!=="number"||l>h||typeof c!=="number")return;
 el("sky"+i).textContent=c===0?"맑음":c===1?"대체로 맑음":c===2?"구름 많음":c===3?"흐림":c<=48?"안개":c<=55?"이슬비":c<=57||c===66||c===67?"어는 비":c<=65?"비":c<=77?"눈":c<=82?"소나기":c<=86?"눈 소나기":"뇌우";
 el("low"+i).textContent=Math.round(l)+"°";
 el("high"+i).textContent=Math.round(h)+"°";
 }
 if(!data.current||typeof data.current.weather_code!=="number")return;
 var rise=minutes(d.sunrise[0]),set=minutes(d.sunset[0]);
 if(!(rise>=0&&rise<set&&set<1440))return;
 updated=Date.now();
 obs={code:data.current.weather_code,rise:rise,set:set,at:updated};
 background(new Date(updated+32400000));
 }catch(e){}
 };
 x.send();
}
function get(path, body) {
  return new Promise(function (ok, fail) {
    var x = new XMLHttpRequest();
    x.open(body ? "POST" : "GET", "/api/" + path);
    x.timeout = 18000;
    x.onload = function () {
      if (x.status !== 200) {
        fail(x.status);
        return;
      }
      try {
        ok(JSON.parse(x.responseText));
      } catch (e) {
        fail(0);
      }
    };
    x.onerror = x.ontimeout = function () {
      fail(0);
    };
    if (body) x.setRequestHeader("Content-Type", "application/json");
    x.send(body ? JSON.stringify(body) : null);
  });
}
function lock(text) {
  active = false;
  el("lock").hidden = false;
  el("board").hidden = true;
  el("notice").textContent = text;
  el("login").hidden = false;
}
function login(body) {
  get("auth", body)
    .then(function (a) {
      if (!a.authenticated && a.required) {
        lock("접속 비밀번호를 입력하세요");
        return;
      }
      active = true;
      el("lock").hidden = true;
      el("board").hidden = false;
      clock();
      refresh();
    })
    .catch(function (n) {
      lock(
        n === 429
          ? "잠시 후 다시 시도하세요"
          : n === 401
            ? "비밀번호를 확인하세요"
            : "연결 또는 서버 설정을 확인하세요",
      );
    });
}
el("login").onsubmit = function (e) {
  e.preventDefault();
  login({ passcode: el("pin").value });
  el("pin").value = "";
};

function tick() {
  if (!document.hidden && active) {
    clock();
    if (Date.now() - updated >= 600000) refresh();
  }
}
document.addEventListener("visibilitychange", tick);
setInterval(tick, 1000);
login();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(function () {});
