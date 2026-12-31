// All times passed to this module are Seoul civil times.
export function scene(code,minute,rise,set){
 var phase=minute<rise-35||minute>=set+35?"night":minute<rise+35?"dawn":minute>=set-35?"dusk":"day";
 var kind=code===0?"clear":code<3?"part":code===3?"cloud":code<50?"fog":code>=95?"storm":(code>=71&&code<=77)||code===85||code===86?"snow":"rain";
 return phase+" "+kind;
}
var palettes={
 night:["#03091e","#163157","#426386"],
 dawn:["#303f81","#e49287","#ffcb86"],
 day:["#10558f","#48a9da","#c8edff"],
 dusk:["#342e69","#c76978","#ffad59"]
};
function gradient(ctx,x,y,r,color){
 var g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,"rgba(170,200,232,0)");
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function disc(ctx,x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function layer(w,h){
 var c=document.createElement("canvas");c.width=w;c.height=h;return c;
}
export function atmosphere(canvas){
 var ctx=canvas.getContext("2d"), base=layer(1,1), puff=layer(240,100);
 if(!ctx)return function(){};
 // Reuse a single crystal sprite across all foreground flakes.
 var flake=layer(40,40),f=flake.getContext("2d");
 f.translate(20,20);f.lineCap="round";f.lineWidth=2.8;f.strokeStyle="#ffffff";
 for(var arm=0;arm<6;arm++){
  f.beginPath();f.moveTo(0,0);f.lineTo(0,-17);
  f.moveTo(-5,-13);f.lineTo(0,-8);f.lineTo(5,-13);
  f.stroke();f.rotate(Math.PI/3);
 }
 var sunny,rays=layer(440,440),sun=rays.getContext("2d");
 sun.translate(220,220);
 var light=sun.createRadialGradient(0,0,15,0,0,219);
 light.addColorStop(0,"#fffde0");light.addColorStop(.32,"rgba(255,248,185,.46)");
 light.addColorStop(1,"rgba(255,255,255,0)");sun.fillStyle=light;
 for(var ray=0;ray<18;ray++){
  var breadth=ray%2?8:20;
  sun.beginPath();sun.moveTo(0,0);sun.lineTo(-breadth,-220);sun.lineTo(breadth,-220);
  sun.fill();sun.rotate(Math.PI/9);
 }
 var particles=[],random=Math.random,soft=puff.getContext("2d");
 for(var j=0;j<24;j++)gradient(soft,42+random()*156,46+random()*14,20+random()*22,"rgba(245,250,255,.52)");
 for(j=0;j<100;j++)particles.push([random(),random(),random()]);
 var key="",pending="",timer,loop,w,h,kind,night,reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
 // Keep the same branching path throughout each strike.
 var bolt=null,strikeAt=0,nextAt=0;
 function strike(now){
  if(!bolt)bolt=layer(w,h);
  bolt.width=w;bolt.height=h;
  var b=bolt.getContext("2d"),side=random()<.5?1:-1;
  if(side<0){b.translate(w,0);b.scale(-1,1);}
  var x=w*(.22+.09*random()),y=-2;
  gradient(b,x,h*.09,h*.44,"rgba(175,192,255,.46)");
  b.lineJoin="round";b.lineCap="round";
  function trace(points,width){
   b.beginPath();b.moveTo(points[0][0],points[0][1]);
   for(var k=1;k<points.length;k++)b.lineTo(points[k][0],points[k][1]);
   var colors=["rgba(105,132,255,.13)","rgba(151,188,255,.44)","#f6fcff"];
   for(var n=0;n<3;n++){
    b.strokeStyle=colors[n];b.lineWidth=width*[9,3,1][n];b.stroke();
   }
  }
  var path=[[x,y]];
  for(var i=1;i<=38;i++){
   y+=h*(.012+.009*random());
   x=Math.max(w*.04,Math.min(w*.34,x+w*((random()-.5)*.039-.006+(i%8===0? 0.034:0))));
   path.push([x,y]);
   if(i%6===3){
    var a=x,d=y,fork=[[a,d]],dir=random()<.5?-1:1;
    for(var j=0;j<9;j++){
     a+=dir*w*(random()*.024-.004);d+=h*random()*.025;
     fork.push([a,d]);
    }
    trace(fork,.85);
   }
  }
  trace(path,2.1);
  strikeAt=now;nextAt=now+6+random()*5;
 }
 function setup(){
  bolt=null;nextAt=Date.now()/1000+.45;
  var parts=key.split(" "),phase=parts[0],colors=palettes[phase];
  night=phase==="night";kind=parts[1];
  sunny=key==="day clear";
  if(sunny)colors=["#0089ee","#74d8ff","#ffefbb"];
  var scale=Math.min(1,800/Math.max(innerWidth,innerHeight));
  w=base.width=canvas.width=Math.round(innerWidth*scale);
  h=base.height=canvas.height=Math.round(innerHeight*scale);
  var b=base.getContext("2d"),g=b.createLinearGradient(0,0,0,h);
  g.addColorStop(0,colors[0]);g.addColorStop(.7,colors[1]);g.addColorStop(1,colors[2]);
  b.fillStyle=g;b.fillRect(0,0,w,h);
  if(sunny){
   var radius=Math.min(w,h)*.066;
   var halo=b.createRadialGradient(.83*w,.19*h,radius,.83*w,.19*h,radius*5.5);
   halo.addColorStop(0,"#ffef85");halo.addColorStop(.22,"rgba(255,246,160,.85)");
   halo.addColorStop(.55,"rgba(255,255,210,.34)");halo.addColorStop(1,"rgba(255,255,255,0)");
   b.fillStyle=halo;b.fillRect(0,0,w,h);
   disc(b,.83*w,.19*h,radius,"#fffef1");
  }else if(kind==="clear"||kind==="part"){
   var x=w*(phase==="dawn"? 0.17:.83),y=h*(night? 0.16:phase==="day"? 0.19:.68);
   gradient(b,x,y,h*.42,night?"#92baff":"#fff7bb");
   disc(b,x,y,h*.043,night?"#ddecff":"#fff6cc");
  }else{
   b.fillStyle=kind==="storm"?"rgba(17,24,47,.88)":"rgba(51,69,88,.64)";
   b.fillRect(0,0,w,h);
  }
  var shade=b.createLinearGradient(0,0,0,h);
  if(sunny){
   shade.addColorStop(0,"rgba(0,42,98,0)");shade.addColorStop(.25,"rgba(0,42,98,.05)");
   shade.addColorStop(.51,"rgba(0,42,98,.50)");shade.addColorStop(.67,"rgba(0,60,118,.32)");
   shade.addColorStop(.84,"rgba(0,34,79,.82)");shade.addColorStop(1,"rgba(0,21,57,.88)");
  }else{
  shade.addColorStop(0,"rgba(0,10,32,.14)");shade.addColorStop(.5,"rgba(0,10,32,.45)");shade.addColorStop(1,"rgba(0,8,24,.91)");
  }
  b.fillStyle=shade;b.fillRect(0,0,w,h);
 }
 function draw(){
  clearTimeout(loop);
  if(document.hidden||!key)return;
  var t=Date.now()/1000,i,p,x,y,z;
  ctx.globalAlpha=1;ctx.drawImage(base,0,0);
  if(sunny){
   ctx.save();ctx.translate(.83*w,.19*h);ctx.rotate((t%120)*Math.PI/60);
   var r=Math.min(w,h)*(.39+.022*Math.sin(t*.95));
   ctx.globalAlpha=.62+.13*Math.sin(t*.95);ctx.drawImage(rays,-r,-r,2*r,2*r);ctx.restore();
  }
  if(night&&(kind==="clear"||kind==="part")){
   for(i=0;i<80;i++){
    p=particles[i];ctx.globalAlpha=.42+.3*Math.sin(t*1.3+i);
    disc(ctx,p[0]*w,p[1]*h*.72,.35+p[2],"white");
   }
  }
  var fog=kind==="fog",count=kind==="clear"?(night?0:3):kind==="part"?5:13;
  for(i=0;i<count;i++){
   p=particles[i];z=w*(fog?1.25:.35+.36*p[2]);
   x=((p[0]+t*(.002+.003*p[2]))%1)*(w+z)-z;
   y=h*(fog?i/count-.16:(i%5)*.105-.18);
   ctx.globalAlpha=(night? 0.36:1)*(kind==="clear"? 0.12:kind==="part"? 0.52:.32);
   if(sunny){y=h*(.015+i*.081);ctx.globalAlpha=.28;z*=.74;}
   ctx.drawImage(puff,x,y,z,z*(fog? 0.22:.41));
  }
  if(kind==="snow"){
   for(i=0;i<96;i++){
    p=particles[i];z=p[2];
    var near=i>=80,mid=i>=44;
    var speed=(near? 0.093:mid? 0.06:.034)*(.8+.4*z);
    y=((p[1]+t*speed)%1)*(h+40)-20;
    x=p[0]*w+(near?26:13)*Math.sin(t*(.52+.24*z)+i);
    var mask=Math.max(0,1-Math.abs(y/h-.5)*5)*Math.max(0,Math.min(1,(.46-Math.abs(x/w-.5))*10));
    if(y>h*.71)mask=Math.max(mask,Math.min(1,(y/h-.71)*20));
    ctx.globalAlpha=(near? 0.98:mid? 0.86:.61)*(1-.68*mask)*(night? 0.87:1);
    if(near){
     var size=15+z*9;
     ctx.save();ctx.translate(x,y);ctx.rotate(t*(i%2?1:-1)*(.23+.38*z));
     ctx.drawImage(flake,-size/2,-size/2,size,size);ctx.restore();
    }else disc(ctx,x,y,mid?2+z*1.6:1+z*.85,"white");
   }
  }
  if(kind==="rain"||kind==="storm"){
   ctx.strokeStyle="#d9ecff";
   for(i=0;i<100;i++){
    p=particles[i];z=p[2];y=((p[1]+t*.68*(.6+z))%1)*(h+30)-15;
    x=p[0]*w+(.5-y/h)*50;
    ctx.globalAlpha=(.24+.5*z)*(night? 0.66:1);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1.5,y+9+10*z);ctx.stroke();
   }
   if(kind==="storm"){
    if(t>=nextAt||reduce.matches&&!bolt)strike(t);
    var age=t-strikeAt;
    if(bolt&&(reduce.matches||age>=0&&age<1.3)){
     ctx.globalAlpha=reduce.matches? 0.58:Math.min(1,age/.10)*Math.pow(1-age/1.3,1.5);
     ctx.drawImage(bolt,0,0);
    }
   }
  }
  if(!reduce.matches)loop=setTimeout(draw,67);
 }
 function resize(){if(key){setup();draw();}}
 window.addEventListener("resize",resize);
 document.addEventListener("visibilitychange",draw);
 if(reduce.addListener)reduce.addListener(draw);
 return function(next){
  if(next===pending)return;
  pending=next;clearTimeout(timer);canvas.style.opacity="0";
  timer=setTimeout(function(){
   key=pending;clearTimeout(loop);
   if(key){resize();canvas.style.opacity="1";}
  },key&&!reduce.matches?850:0);
 };
}
