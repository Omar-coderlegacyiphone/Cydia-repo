// Written in old JavaScript on purpose: iOS 4's Safari runs this too.
// "modern" turns on the 3D phones, the opening and the bar that follows you; iOS 4 gets the still version.
(function(){
  function $(id){ return document.getElementById(id); }
  function each(sel,fn,root){ var l=(root||document).querySelectorAll(sel); for(var i=0;i<l.length;i++) fn(l[i],i); }
  var modern=!!(window.CSS && CSS.supports && CSS.supports("transform-style","preserve-3d") && window.requestAnimationFrame);
  var calm=!!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  if(modern) document.body.className="js modern"+(calm?" calm":"");
  function tf(n,v){ n.style.webkitTransform=v; n.style.transform=v; }

  // ---- the spare 3D iPhone 4, for browsers with no WebGL: a front, a back, flat steel sides, and thin slices that round the corners ----
  var STEEL=["#6d7076","#9b9ea4","#d9dbdf","#eceef0","#c3c6ca","#b2b5ba","#c3c6ca","#eceef0","#d9dbdf","#9b9ea4","#6d7076"];
  function solid(p){
    var z, n, i;
    function part(cls,css,html){ n=document.createElement("div"); n.className=cls; n.style.cssText=css; if(html) n.innerHTML=html; p.appendChild(n); }
    for(z=-29;z<=29;z+=2){
      if(Math.abs(z)>23) part("slice","background:#08080a;left:2px;top:2px;right:2px;bottom:2px;border-radius:56px;transform:translateZ("+z+"px)");
      else { i=Math.round((z+23)/46*(STEEL.length-1)); part("slice","background:"+STEEL[i]+";transform:translateZ("+z+"px)"); }
    }
    part("side sl","", "<u style='top:44px;height:34px'></u><u class='o' style='top:118px'></u><u class='o' style='top:190px'></u><s style='bottom:20px'></s>");
    part("side sr","", "<s style='bottom:20px'></s>");
    part("side st","", "<u class='pw'></u><em></em>");
    part("side sb","", "<u class='dock'></u>");
    part("ph rear","", "<i class='lens'></i><i class='flash'></i><img src='site/wordmark.png' width='240' height='60' alt=''>");
  }
  // The real model (phone3d.js) draws the body on a canvas; the page's own screen sits on its glass.
  var heroGL=null, lookGL=null, spare=!modern;
  function noGL(){ if(spare) return; spare=true; document.body.className=document.body.className.replace(" gl",""); each(".p3d",solid); fitHero(); place(); }

  // ---- the opening: the number rewinds from 9 to 3, then the phone swings in ----
  var hero=$("top"), hphone=$("hphone"), digit=$("digit");
  var hs=1, hk=calm?1:0, hgo=0; // the phone's size, and how far its swing has got (0 to 1)
  function drawHero(){
    if(!heroGL || !heroGL.ok) return;
    var k=1-Math.pow(1-hk,4), rx=90-32*k, rz=98-8*k;
    heroGL.draw(Phone3D.matrix(0,0,hs,rx,0,rz),0);
    tf(hphone,"scale3d("+hs+","+hs+","+hs+") rotateX("+rx+"deg) rotateZ("+rz+"deg)");
    hphone.parentNode.style.opacity=Math.min(1,hk*6);
  }
  function swing(now){
    if(!hgo) hgo=now;
    hk=Math.min(1,(now-hgo)/2100); drawHero();
    if(hk<1) requestAnimationFrame(swing);
  }
  function fitHero(){
    if(!modern) return;
    // sized from the lettering, so "iOS 3" always shows around the phone
    hs=parseFloat(getComputedStyle(hero.querySelector(".word")).fontSize)/495;
    hphone.style.setProperty("--s",hs.toFixed(3));
    if(spare){ hphone.style.transform=""; hphone.parentNode.style.opacity=""; return; }
    var w=Math.ceil(hs*1000), h=Math.ceil(hs*760), c=$("herogl");
    if(heroGL){ heroGL.size(w,h); c.style.left=-w/2+"px"; c.style.top=-h/2+"px"; drawHero(); }
  }
  window.addEventListener("resize",fitHero,false);
  if(modern && !calm){
    // Counted in drawn frames, so it waits for you if the page opens in a background tab.
    var flips=[1000,1090,1185,1295,1435,1625,1905], t0=0, lit=false;
    digit.innerHTML="9"; hero.className="hero wait";
    var tick=function(now){
      if(!t0){ t0=now; hero.className="hero play"; }
      var n=9; while(n>3 && now-t0>=flips[9-n]) n--;
      if(digit.innerHTML!==String(n)) digit.innerHTML=n;
      if(n===3){ hero.className="hero play lit"; lit=true; if(heroGL && heroGL.ok) requestAnimationFrame(swing); } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---- highlights: plays by itself while you can see it; dots, pause and swipe ----
  var rail=$("rail"), cards=rail.querySelectorAll(".card"), dots=$("dots"), playb=$("play");
  var at=0, playing=!calm, seen=false, timer=null;
  function paint(){
    each("button",function(b,i){ b.className=i===at?(playing && seen?"on run":"on"):""; if(i===at) b.setAttribute("aria-current","true"); else b.removeAttribute("aria-current"); },dots);
    playb.className=playing?"":"paused"; playb.setAttribute("aria-label",playing?"Pause":"Play");
    each(".card",function(c,i){ var k=c.className.replace(/ now/g,""); c.className=i===at?k+" now":k; },rail);
  }
  function go(i){
    at=(i+cards.length)%cards.length;
    tf(rail,"translateX("+(cards[0].offsetLeft-cards[at].offsetLeft)+"px)");
    paint(); wait();
  }
  function wait(){ clearTimeout(timer); if(playing && seen) timer=setTimeout(function(){ go(at+1); },6000); }
  each(".card",function(c,i){
    var b=document.createElement("button"); b.type="button"; b.innerHTML="<i></i>";
    b.setAttribute("aria-label","Highlight "+(i+1)); b.onclick=function(){ go(i); }; dots.appendChild(b);
  },rail);
  playb.onclick=function(){ playing=!playing; paint(); wait(); };
  window.addEventListener("resize",function(){ go(at); },false);
  var sx=null, sy=0;
  rail.addEventListener("touchstart",function(e){ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },false);
  rail.addEventListener("touchend",function(e){
    var t=e.changedTouches[0], dx=t.clientX-sx;
    if(sx!==null && Math.abs(dx)>40 && Math.abs(dx)>Math.abs(t.clientY-sy)) go(Math.max(0,Math.min(cards.length-1,at+(dx<0?1:-1))));
    sx=null;
  },false);

  // ---- scrolling: the bar, the gallery's start and stop, and the words that light up ----
  var say=$("say"), words=[], bar=$("bar");
  if(modern && !calm){
    var parts=say.innerHTML.split(" "); say.innerHTML="";
    for(var q=0;q<parts.length;q++){ var sp=document.createElement("span"); sp.innerHTML=parts[q]; say.appendChild(sp); say.appendChild(document.createTextNode(" ")); words.push(sp); }
  }
  function onScroll(){
    var vh=window.innerHeight, r=rail.getBoundingClientRect(), v=r.top<vh*0.75 && r.bottom>vh*0.2;
    if(v!==seen){ seen=v; paint(); wait(); }
    if(!modern) return;
    var past=hero.getBoundingClientRect().bottom<60;
    if(past!==(bar.className==="show")){ bar.className=past?"show":""; bar.setAttribute("aria-hidden",past?"false":"true"); }
    if(words.length){
      var s=say.getBoundingClientRect(), p=(vh*0.86-s.top)/(vh*0.42+s.height);
      for(var i=0;i<words.length;i++) words[i].className=i/words.length<p?"lit":"";
    }
  }
  window.addEventListener("scroll",onScroll,false);
  go(0); onScroll();

  // ---- closer look: each button turns the phone; drag it to turn it yourself ----
  var phone=$("phone"), stage=$("stage"), track=$("track"), knob=$("knob"), hint=$("hint"), caption=$("caption");
  var rx=0, ry=-18, zoom=1, tx=0, ty=0;
  var POSE={slide:[0,-18,1,0,0], home:[4,20,1,0,0], pick:[0,-8,1.7,98,-109], extras:[0,8,1.7,-90,-109], back:[-34,-26,1,0,20]};
  function fitted(){ return Math.min(1,(stage.offsetHeight-44)/739); }
  var now3=null, from3=null, ft=0, white=0, cw=0; // where the phone is now, and the turn it is making
  function show3(){
    var s=fitted()*now3[2], x=now3[3]*s, y=now3[4]*s;
    lookGL.draw(Phone3D.matrix(x,y,s,now3[0],now3[1],0),cw);
    tf(phone,"translate(-50%,-50%) translate("+x+"px,"+y+"px) scale3d("+s+","+s+","+s+") rotateX("+now3[0]+"deg) rotateY("+now3[1]+"deg)");
  }
  function turn(now){
    if(!from3) return;
    if(!ft) ft=now;
    var k=calm?1:Math.min(1,(now-ft)/1100), e=1-Math.pow(1-k,4), to=[rx,ry,zoom,tx,ty,white];
    for(var i=0;i<5;i++) now3[i]=from3[i]+(to[i]-from3[i])*e;
    cw=from3[5]+(white-from3[5])*e;
    show3();
    if(k<1) requestAnimationFrame(turn); else from3=null;
  }
  function move3(){ var go=!from3; from3=now3.concat(cw); ft=0; if(go) requestAnimationFrame(turn); }
  function place(jump){
    if(!spare){
      if(!lookGL || !lookGL.ok) return;
      lookGL.size(stage.offsetWidth,stage.offsetHeight);
      if(jump===true || !now3){ from3=null; now3=[rx,ry,zoom,tx,ty]; show3(); }
      else if(jump==="turn") move3(); else show3();
      return;
    }
    var s=fitted()*zoom, m="translate(-50%,-50%) ";
    if(!modern){ tf(phone,"scale("+fitted()+")"); return; }
    tf(phone,m+"translate("+(tx*s)+"px,"+(ty*s)+"px) scale3d("+s+","+s+","+s+") rotateX("+rx+"deg) rotateY("+ry+"deg)");
  }
  function pose(k){ var p=POSE[k]; rx=p[0]; ry=ry-((ry-p[1])%360+540)%360+180; zoom=p[2]; tx=p[3]; ty=p[4]; phone.style.transitionDuration=""; place("turn"); }
  each(".opt",function(o){
    o.querySelector("button").onclick=function(){
      each(".opt",function(x){ var on=x===o; x.className=on?"opt open":"opt"; x.querySelector("button").setAttribute("aria-expanded",on?"true":"false"); });
      var k=o.getAttribute("data-pose");
      if(k==="home") start(); else reset();
      pose(k);
    };
  });
  var turning=false, lx=0, ly=0;
  if(modern){
    stage.addEventListener("pointerdown",function(e){
      if(e.target.closest("button")) return;
      turning=true; if(now3){ rx=now3[0]; ry=now3[1]; } lx=e.clientX; ly=e.clientY; phone.style.transitionDuration="0s"; stage.setPointerCapture(e.pointerId);
    },false);
    stage.addEventListener("pointermove",function(e){
      if(!turning) return;
      ry+=(e.clientX-lx)*0.5; rx=Math.max(-50,Math.min(50,rx-(e.clientY-ly)*0.3)); lx=e.clientX; ly=e.clientY; if(now3){ zoom=now3[2]; tx=now3[3]; ty=now3[4]; } place(true);
    },false);
    var stop=function(){ turning=false; };
    stage.addEventListener("pointerup",stop,false); stage.addEventListener("pointercancel",stop,false);
  }
  window.addEventListener("resize",place,false);
  each("#colors button",function(b){ b.onclick=function(){
    white=b.getAttribute("data-c")==="white"?1:0; stage.className=white?"white":"";
    each("#colors button",function(x){ x.setAttribute("aria-pressed",x===b?"true":"false"); });
    place("turn");
  }; });
  if(!modern) place();
  else {
    if(window.Phone3D){
      document.body.className+=" gl";
      heroGL=Phone3D($("herogl"),2300,function(ok){ if(!ok) return noGL(); setTimeout(function(){ if(spare) return; fitHero(); if(!calm && lit && !hgo) requestAnimationFrame(swing); },0); });
      if(heroGL) lookGL=Phone3D($("lookgl"),1900,function(ok){ if(!ok) return noGL(); setTimeout(place,0); });
      setTimeout(function(){ if(!heroGL || !heroGL.ok) noGL(); },9000);
    }
    if(!heroGL || !lookGL) noGL();
  }

  // ---- the slider ----
  var MIN=2, MAX=219, left=MIN, startX=0, startLeft=MIN, dragging=false, busy=false, timers=[];
  function setLeft(x){ left=x; knob.style.left=x+"px"; var o=1-(x-MIN)/70; hint.style.opacity=o<0?0:o; }
  function scale(){ var r=track.getBoundingClientRect(); return (r.right-r.left)/284 || 1; }
  function pos(e){ return e.touches && e.touches.length ? e.touches[0].clientX : e.clientX; }
  function later(fn,ms){ timers.push(setTimeout(fn,ms)); }
  function start(){
    if(busy) return;
    busy=true; knob.className="snap"; setLeft(MAX);
    later(function(){ phone.className="p3d boot"; caption.innerHTML="Starting iOS 3."; },300);
    later(function(){ phone.className="p3d on"; caption.innerHTML="That's iOS 3. Press Home to go back."; },1500);
  }
  function reset(){
    if(!busy) return;
    while(timers.length) clearTimeout(timers.pop());
    busy=false; phone.className="p3d"; knob.className="snap"; setLeft(MIN);
    caption.innerHTML="Slide to start iOS 3.";
  }
  function down(e){
    if(busy || (e.button && e.button!==0)) return;
    if(e.type==="touchstart") e.preventDefault();
    dragging=true; startX=pos(e); startLeft=left; knob.className="";
  }
  function move(e){
    if(!dragging) return;
    e.preventDefault();
    var x=startLeft+(pos(e)-startX)/scale();
    setLeft(x<MIN?MIN:x>MAX?MAX:x);
  }
  function up(){
    if(!dragging) return;
    dragging=false; knob.className="snap";
    if(MAX-left<18) start(); else setLeft(MIN);
  }
  knob.addEventListener("touchstart",down,false);
  knob.addEventListener("touchmove",move,false);
  knob.addEventListener("touchend",up,false);
  knob.addEventListener("touchcancel",up,false);
  knob.addEventListener("mousedown",down,false);
  document.addEventListener("mousemove",move,false);
  document.addEventListener("mouseup",up,false);
  // Enter or Space on the slider (a click with no pointer behind it) starts it too
  knob.addEventListener("click",function(e){ if(e.detail===0) start(); },false);
  $("homebtn").addEventListener("click",reset,false);

  // ---- the repo's address: always shown as http, wherever the site is hosted ----
  var base="http://omar-coderlegacyiphone.github.io/Cydia-repo/";
  if(/^https?:$/.test(location.protocol)) base="http://"+location.host+location.pathname.replace(/[^\/]*$/,"");
  $("url").innerHTML="";
  $("url").appendChild(document.createTextNode(base));
  $("cydia").href="cydia://url/https://cydia.saurik.com/api/share#?source="+base;
  $("sileo").href="sileo://source/"+base;
  $("zebra").href="zbra://sources/add/"+base;

  // The new clipboard API needs https, so this uses the old way.
  $("copy").addEventListener("click",function(){
    var b=this, ok=false;
    try{
      var r=document.createRange(), s=window.getSelection();
      r.selectNodeContents($("url")); s.removeAllRanges(); s.addRange(r);
      ok=document.execCommand("copy");
      if(ok) s.removeAllRanges();
    }catch(err){}
    b.innerHTML=ok?"Copied":"Press and hold the address to copy it";
    setTimeout(function(){ b.innerHTML="Copy address"; },2500);
  },false);

  // ---- packages: read the repo's own Packages file, so a new upload shows up by itself ----
  var ios=/iPhone|iPod|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints>1);
  var HIDE={"com.throwback.app":1,"com.thr0wback.decryptrootfs":1}; // the top of the page; the empty move-over package

  function parse(t){
    var out=[], blocks=t.replace(/\r/g,"").split(/\n\n+/);
    for(var i=0;i<blocks.length;i++){
      var p={}, lines=blocks[i].split("\n");
      for(var j=0;j<lines.length;j++){
        var m=/^([A-Za-z0-9\-]+):\s*(.*)$/.exec(lines[j]);
        if(m) p[m[1]]=m[2]; // lines that start with a space carry on a long description: not needed here
      }
      if(p.Package && p.Version && p.Filename) out.push(p);
    }
    return out;
  }
  function newer(a,b){ // is version a newer than b
    var x=a.match(/\d+|[^\d.]+/g)||[], y=b.match(/\d+|[^\d.]+/g)||[];
    for(var i=0;i<Math.max(x.length,y.length);i++){
      var m=x[i]||"0", n=y[i]||"0";
      if(/^\d+$/.test(m) && /^\d+$/.test(n)){ m=parseInt(m,10); n=parseInt(n,10); }
      if(m!==n) return m>n;
    }
    return false;
  }
  function path(f){ var a=f.split("/"); for(var i=0;i<a.length;i++) a[i]=encodeURIComponent(a[i]); return a.join("/"); }
  function works(d){
    var lo=/firmware \(>= ([\d.]+)\)/.exec(d||""), hi=/firmware \(<= ([\d.]+)\)/.exec(d||"");
    if(lo && hi) return " for iOS "+lo[1]+" to "+hi[1];
    if(lo) return " for iOS "+lo[1]+" or later";
    if(hi) return " for iOS "+hi[1]+" or earlier";
    return "";
  }
  function info(p){
    var by=(p.Author||"").replace(/\s*<[^>]*>/g,"");
    return "Version "+p.Version+works(p.Depends)+(by && by!=="User"?", by "+by:"");
  }
  function add(tag,cls,text,to){
    var n=document.createElement(tag); if(cls) n.className=cls;
    n.appendChild(document.createTextNode(text)); to.appendChild(n); return n;
  }
  function link(a,id,file){
    if(ios) a.href="cydia://package/"+id;
    else if(file) a.href=path(file);
  }
  function fill(text){
    var all=parse(text), best={}, order=[], rows={}, i, p;
    if(!all.length) return;
    for(i=0;i<all.length;i++){
      p=all[i];
      if(!best[p.Package]) order.push(p.Package);
      if(!best[p.Package] || newer(p.Version,best[p.Package].Version)) best[p.Package]=p;
    }
    each(".pkg",function(n){
      var id=n.getAttribute("data-id"), b=best[id];
      if(!b){ n.parentNode.removeChild(n); return; }
      rows[id]=1;
      n.querySelector(".meta").innerHTML="";
      n.querySelector(".meta").appendChild(document.createTextNode(info(b)));
      link(n.querySelector(".get"),id,b.Filename);
    });
    for(i=0;i<order.length;i++){
      p=best[order[i]];
      if(rows[p.Package] || HIDE[p.Package]) continue;
      var n=document.createElement("div"); n.className="pkg"; n.setAttribute("data-id",p.Package);
      link(add("a","get",ios?"Get":"Download",n),p.Package,p.Filename);
      add("h3","",p.Name||p.Package,n);
      add("p","",p.Description||"",n);
      add("p","small meta",info(p),n);
      $("list").appendChild(n);
    }
    each("[data-version]",function(n){ var b=best[n.getAttribute("data-version")]; if(b) n.innerHTML=b.Version.replace(/[<&]/g,""); });
    each("[data-get]",function(n){ var id=n.getAttribute("data-get"); if(best[id]) link(n,id,best[id].Filename); });
  }

  each(".get",function(a){ if(ios) a.innerHTML="Get"; link(a,a.parentNode.getAttribute("data-id")); });
  each("[data-get]",function(a){ link(a,a.getAttribute("data-get")); });
  try{
    var x=new XMLHttpRequest();
    x.open("GET","Packages",true);
    if(x.overrideMimeType) x.overrideMimeType("text/plain; charset=utf-8");
    x.onreadystatechange=function(){ if(x.readyState===4 && x.status===200) fill(x.responseText); };
    x.send(null);
  }catch(err){}
})();
