// The repo's own page. Old JavaScript on purpose: iOS 4's Safari runs this too, and gets the still version.
(function(){
  function $(id){ return document.getElementById(id); }
  function each(sel,fn,root){ var l=(root||document).querySelectorAll(sel); for(var i=0;i<l.length;i++) fn(l[i],i); }
  var modern=!!(window.CSS && CSS.supports && CSS.supports("transform-style","preserve-3d") && window.requestAnimationFrame);
  var calm=!!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  var body=document.body, open=$("add"), hst=$("hst"), phone=$("phone"), spot=$("spot"), logo=$("logo"), app=$("app");
  var ios=/iPhone|iPod|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints>1);
  if(ios){ each("#releases [data-get]",function(a){ a.innerHTML="Get"; }); $("gh15").style.display="none"; } // Cydia and Sileo pick the right file themselves

  // ---- the opening: the logo is the bottom of a phone; pull back and there is the rest of it ----
  var EYE=2600, HOME=303.5, EDGE=236.5; // how far the Home button and the screen's bottom edge sit below the phone's middle
  var gl=null, k=1, t0=0, rx=3, ry=-16, W=0, H=0, end=null, played=true;
  function near(s){ return EYE/(EYE-30.6*s); } // the glass is a little closer than the phone's middle
  function first(){ return Math.max(3.4,W/300); }
  function measure(){
    W=open.offsetWidth; H=open.offsetHeight;
    var h=spot.offsetHeight, s=Math.min((h-12)/739/near(.9),1.12);
    end={s:s, y:spot.offsetTop+h/2-H/2};
    open.style.setProperty("--half",Math.round(376*s/2+Math.max(26,W*.03))+"px");
    if(gl) gl.size(W,H);
    var a=first(), m=near(a)*a, y=mid(), g=$("lglass"), r=$("lring"), q=$("lsq");
    g.style.top=y-(HOME-EDGE)*m+"px";
    r.style.width=r.style.height=66*m+"px"; r.style.marginLeft=-33*m+"px"; r.style.top=y-33*m+"px";
    q.style.width=q.style.height=22*m+"px"; q.style.left=q.style.top=22*m+"px"; q.style.borderWidth=2*m+"px"; q.style.borderRadius=6*m+"px";
  }
  function view(){ return Math.min(H,window.innerHeight); }
  function mid(){ return view()*.64; }
  function draw(){
    if(!gl || !gl.ok || !end) return;
    var e=k<.5?4*k*k*k:1-Math.pow(2-2*k,3)/2, a=first();
    var s=a*Math.pow(end.s/a,e), from=mid()-H/2, to=near(end.s)*(end.y+HOME*end.s); // where the Home button is on the page
    var y=(from+(to-from)*e)/near(s)-HOME*s, x=rx*e, z=ry*e;
    gl.draw(Phone3D.matrix(0,y,s,x,z,0),0);
    var v="translate(-50%,-50%) translate(0px,"+y+"px) scale3d("+s+","+s+","+s+") rotateX("+x+"deg) rotateY("+z+"deg)";
    phone.style.webkitTransform=v; phone.style.transform=v;
  }
  function cls(){ open.className="open"+(played?"":" wait")+(logo.up?" logo":""); }
  function pull(now){
    if(!t0) t0=now;
    k=Math.max(0,Math.min(1,(now-t0-450)/1900)); draw();
    if(k>.66 && !played){ played=true; cls(); }
    if(k<1) requestAnimationFrame(pull);
  }
  function still(){ body.className="repo js flat"+(calm?"":" move"); open.className="open"; phone.style.webkitTransform=phone.style.transform=""; gl=null; modern=false; }
  if(modern){
    body.className="repo js modern gl"+(calm?" calm":" move");
    var skip=calm || !!location.hash || window.pageYOffset>40;
    if(!skip){ played=false; k=0; logo.up=true; cls(); } else hst.className="late";
    measure();
    if(window.Phone3D) gl=Phone3D($("homegl"),EYE,function(ok){
      setTimeout(function(){
        if(!ok || !gl) return still();
        measure(); draw();
        if(!skip) requestAnimationFrame(function(){ logo.up=false; logo.className="show"; cls(); requestAnimationFrame(pull); });
        else hst.className="";
      },0);
    });
    if(!gl) still();
    else if(!skip) setTimeout(function(){ // slow connection: don't hold the words back, let the phone come when it's ready
      if(gl && gl.ok) return;
      skip=true; played=true; k=1; logo.up=false; hst.className="late"; cls();
    },2500);
    window.addEventListener("resize",function(){ if(modern){ measure(); draw(); } },false);
  }

  // drag the phone to turn it; let go and it turns back
  var down=null, moved=false, back=0;
  function home(now){
    if(down || !modern) return;
    var d=Math.min(1,(now-back)/700), e=1-Math.pow(1-d,3);
    rx=home.x+(3-home.x)*e; ry=home.y+(-16-home.y)*e; draw();
    if(d<1) requestAnimationFrame(home);
  }
  if(modern){
    phone.addEventListener("pointerdown",function(e){ if(k<1 || (e.button && e.button!==0)) return; down={x:e.clientX,y:e.clientY,rx:rx,ry:ry,id:e.pointerId}; moved=false; },false);
    window.addEventListener("pointermove",function(e){
      if(!down || e.pointerId!==down.id || !modern) return;
      var dx=e.clientX-down.x, dy=e.clientY-down.y;
      if(!moved && Math.abs(dx)<7 && Math.abs(dy)<7) return;
      moved=true; ry=down.ry+dx*.5; rx=Math.max(-45,Math.min(45,down.rx-dy*.3)); draw();
    },false);
    var up=function(){
      if(!down) return; down=null;
      if(moved){ home.x=rx; home.y=((ry+16)%360+540)%360-180-16; requestAnimationFrame(function(n){ back=n; home(n); }); }
    };
    window.addEventListener("pointerup",up,false); window.addEventListener("pointercancel",up,false);
    phone.addEventListener("click",function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved=false; } },true);
    phone.addEventListener("dragstart",function(e){ e.preventDefault(); },false);
  }

  // ---- the apps on the phone: each opens its package, read from the list further down ----
  var was=null;
  function make(tag,cls,text,to){ var n=document.createElement(tag); if(cls) n.className=cls; if(text) n.appendChild(document.createTextNode(text)); to.appendChild(n); return n; }
  function words(n){ return n?(n.textContent||"").replace(/\s+/g," "):""; }
  each(".ic",function(b,i){ b.onclick=function(){
    var row=document.querySelector('.pkg[data-id="'+b.getAttribute("data-app")+'"]'); if(!row) return;
    app.innerHTML=""; was=b;
    make("div","top",words(row.querySelector("h3")),app);
    var p=make("div","pad","",app), im=make("img","pic","",p), g=row.querySelector(".get"), a;
    im.src=row.querySelector(".icon").src; im.width=im.height=72; im.alt="";
    make("b","",words(row.querySelector("h3")),p);
    make("p","",words(row.querySelectorAll("p")[0]),p);
    make("p","v",words(row.querySelector(".meta")),p);
    a=make("a","btn",words(g),p); a.href=g.href;
    app.style.webkitTransformOrigin=app.style.transformOrigin=(b.offsetLeft+38)+"px "+(b.offsetTop+30)+"px";
    app.className="on";
    if(modern) a.focus({preventScroll:true});
  }; });
  $("homebtn").onclick=function(){ if(app.className!=="on") return; app.className=""; if(was && modern) was.focus({preventScroll:true}); };

  // ---- scrolling: the bar, and each tile's one moment ----
  var bar=$("bar"), tiles=document.querySelectorAll(".tile");
  function onScroll(){
    var vh=window.innerHeight, i, r, past;
    for(i=0;i<tiles.length;i++) if(tiles[i].className.indexOf("seen")<0){
      r=tiles[i].getBoundingClientRect();
      if(r.top<vh*.55 && r.bottom>vh*.2) tiles[i].className+=" seen";
    }
    if(!modern) return;
    past=open.getBoundingClientRect().bottom<60;
    if(past!==(bar.className==="show")){ bar.className=past?"show":""; bar.setAttribute("aria-hidden",past?"false":"true"); }
  }
  window.addEventListener("scroll",onScroll,false); window.addEventListener("resize",onScroll,false); onScroll();

  // the partition bar in the HFS+ tile can be dragged
  var disk=$("disk"), held=false;
  function split(e){ var r=disk.getBoundingClientRect(), p=Math.max(14,Math.min(80,(e.clientX-r.left)/r.width*100)); $("sys").style.width=$("grip").style.left=p+"%"; }
  if(window.PointerEvent){
    disk.addEventListener("pointerdown",function(e){ held=true; disk.className="disk held"; try{ disk.setPointerCapture(e.pointerId); }catch(x){} split(e); },false);
    disk.addEventListener("pointermove",function(e){ if(held) split(e); },false);
    var drop=function(){ held=false; };
    disk.addEventListener("pointerup",drop,false); disk.addEventListener("pointercancel",drop,false);
  }

  // ---- which iOS each package runs on ----
  // Apple went from iOS 18 straight to 26. 26.0.1 is the newest with a jailbreak (Dopamine's own list, December 2026).
  var VERS=[0,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,26], on=0, pick=$("pick"), list=$("list"), files={}, order=[];
  var JAIL={15:"Jailbreaks for iOS 15: Dopamine, or palera1n on A8 to A11.",16:"Jailbreaks for iOS 16: Dopamine, or palera1n on A8 to A11.",
    17:"Dopamine works on iOS 17 with A8 to A13. With A14 and newer, only up to 17.3.1.",
    18:"Dopamine works up to iOS 18.7.1, on A8 to A13 only.",
    26:"Dopamine works on iOS 26.0 and 26.0.1, on A12 and A13 only. Nothing newer has a jailbreak yet."};
  function major(re,d){ var m=re.exec(d||""); return m?parseInt(m[1],10):0; }
  function within(v,lo,hi){ return (!lo || v>=lo) && (!hi || v<=hi); }
  // yes, no, root (only on a rootful jailbreak: palera1n has one up to iOS 18, Dopamine doesn't) or ask (the package doesn't say)
  function runs(n,v){
    var f=files[n.getAttribute("data-id")], r=n.getAttribute("data-ios"), m=r?r.split("-"):null, got="no", i, lo, hi, s;
    if(n.getAttribute("data-fixed") || !f) return !m?"ask":!within(v,+m[0],+m[1])?"no":v>18?"no":v>=15?"root":"yes";
    for(i=0;i<f.length;i++){
      lo=major(/firmware \(>=? ?([\d.]+)/,f[i].Depends); hi=major(/firmware \(<= ?([\d.]+)/,f[i].Depends) || major(/firmware \(<<? ?([\d.]+)/,f[i].Depends)-1; if(hi<0) hi=0;
      s=!within(v,lo,hi) || (m && v<+m[0])?"no":m && +m[1] && v>+m[1]?(n.getAttribute("data-more")?"ask":"no"):/arm64/.test(f[i].Architecture)?(v>=15?"yes":"no"):v>18?"no":v>=15?"root":lo || hi?"yes":"ask";
      if(s==="yes") return s;
      if(s!=="no") got=s;
    }
    return got;
  }
  var SAY={yes:"Compatible",no:"Not compatible",root:"Rootful jailbreak only",ask:"Not tested"}, RANK={yes:0,root:1,ask:2,no:3};
  function sort(v){
    on=v; var yes=0, root=0, all=0, rows=[], i;
    each("button",function(b){ var me=+b.getAttribute("data-v")===v; b.className=me?"on":""; b.setAttribute("aria-pressed",me?"true":"false"); },pick);
    each(".pkg",function(n){
      if(!n.getAttribute("data-n")) n.setAttribute("data-n",order.push(1));
      var s=v?runs(n,v):"", b=n.querySelector(".fits");
      if(!b){ b=document.createElement("p"); n.appendChild(b); }
      b.className="fits "+s; b.innerHTML=s?SAY[s]+(s==="yes"?" with iOS "+v:""):"";
      n.className=s==="no"?"pkg off":"pkg"; all++; if(s==="yes") yes++; if(s==="root") root++;
      rows.push([RANK[s]||0,+n.getAttribute("data-n"),n]);
    });
    rows.sort(function(a,b){ return a[0]-b[0] || a[1]-b[1]; });
    for(i=0;i<rows.length;i++) list.appendChild(rows[i][2]);
    $("count").innerHTML=!v?all+" packages":yes?yes+" of "+all+" packages "+(yes===1?"is":"are")+" compatible with iOS "+v:root?root+" of "+all+" packages, and only on a rootful jailbreak":"No packages for iOS "+v+" yet";
    $("jail").innerHTML=JAIL[v]||"";
    aim(v);
  }
  function path(p){ var a=p.Filename.split("/"); for(var i=0;i<a.length;i++) a[i]=encodeURIComponent(a[i]); return a.join("/"); }
  // on a computer, Download gives the file made for the version you picked
  function aim(v){
    if(ios) return;
    each(".pkg",function(n){
      var f=files[n.getAttribute("data-id")], i, best=null; if(!f) return;
      for(i=0;i<f.length;i++) if(!best || /arm64/.test(f[i].Architecture)===(v>=15)) best=f[i];
      n.querySelector(".get").href=path(best);
    });
  }
  for(var i=0;i<VERS.length;i++) (function(v){
    var b=document.createElement("button"); b.type="button"; b.setAttribute("data-v",v); b.innerHTML=v||"All"; if(v) b.setAttribute("aria-label","iOS "+v); b.onclick=function(){ sort(v); }; pick.appendChild(b);
  })(VERS[i]);
  each("[data-pick]",function(a){ a.addEventListener("click",function(){ sort(+a.getAttribute("data-pick")); },false); });
  // repo.js calls this once it has read the repo's own Packages file
  window.onRepo=function(best,all){
    for(var i=0;i<all.length;i++){ var p=all[i]; if(p.Version===best[p.Package].Version) (files[p.Package]=files[p.Package]||[]).push(p); }
    each(".tile",function(n){ var id=n.getAttribute("data-id"); if(id && !best[id]) n.parentNode.removeChild(n); });
    each(".ic",function(n){ if(!best[n.getAttribute("data-app")]) n.parentNode.removeChild(n); });
    sort(on);
    if(ios) return;
    each("#releases [data-get]",function(a){ // two files for one package: the tile's main button is the one for older iOS
      var f=files[a.getAttribute("data-get")]||[]; if(f.length<2) return;
      for(var i=0;i<f.length;i++) if(/arm64/.test(f[i].Architecture)) $("gh15").href=path(f[i]); else a.href=path(f[i]);
    });
  };
  var mine=/(?:iPhone|CPU) OS (\d+)_/.exec(navigator.userAgent), my=mine?+mine[1]:0, known=0;
  var saf=/Version\/(\d+)/.exec(navigator.userAgent); if(mine && saf && +saf[1]>=26) my=+saf[1]; // Safari 26 and later still call themselves iOS 18
  for(i=0;i<VERS.length;i++) if(VERS[i]===my) known=my;
  sort(known);
})();
