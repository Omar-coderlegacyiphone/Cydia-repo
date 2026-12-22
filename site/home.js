// The repo's own page. Old JavaScript on purpose: iOS 4's Safari runs this too, and gets the still version.
(function(){
  function $(id){ return document.getElementById(id); }
  function each(sel,fn,root){ var l=(root||document).querySelectorAll(sel); for(var i=0;i<l.length;i++) fn(l[i],i); }
  var modern=!!(window.CSS && CSS.supports && CSS.supports("transform-style","preserve-3d") && window.requestAnimationFrame);
  var calm=!!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  var body=document.body, open=$("add"), hst=$("hst"), phone=$("phone"), spot=$("spot"), logo=$("logo"), app=$("app");
  var ios=/iPhone|iPod|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints>1);
  if(ios) each("#releases [data-get]",function(a){ a.innerHTML="Get"; });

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
    app.style.webkitTransformOrigin=app.style.transformOrigin=(58+(i%3)*102)+"px "+(80+Math.floor(i/3)*122)+"px";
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
  var on=0, pick=$("pick"), VERS=[0,2,3,4,5,6,7];
  function sort(v){
    on=v; var yes=0, all=0, vague=0;
    each("button",function(b){ var me=+b.getAttribute("data-v")===v; b.className=me?"on":""; b.setAttribute("aria-pressed",me?"true":"false"); },pick);
    each(".pkg",function(n){
      var r=n.getAttribute("data-ios"), m=r?r.split("-"):null, ok=!v || !m || ((!m[0] || v>=+m[0]) && (!m[1] || v<=+m[1]));
      all++; if(ok && m) yes++; if(!m) vague++;
      n.className=ok?"pkg":"pkg off";
    });
    $("count").innerHTML=!v?all+" packages":yes+(yes===1?" package runs":" packages run")+" on iOS "+v+"."+(vague?" "+vague+(vague===1?" more doesn't":" more don't")+" say which iOS they need.":"");
  }
  for(var i=0;i<VERS.length;i++) (function(v){
    var b=document.createElement("button"); b.type="button"; b.setAttribute("data-v",v); b.innerHTML=v?"iOS "+v:"All"; b.onclick=function(){ sort(v); }; pick.appendChild(b);
  })(VERS[i]);
  // repo.js calls this once it has read the repo's own Packages file
  window.onRepo=function(best){
    function major(re,d){ var m=re.exec(d||""); return m?parseInt(m[1],10):""; }
    each(".pkg",function(n){
      if(n.getAttribute("data-fixed")) return; // the page knows better than the package
      var d=(best[n.getAttribute("data-id")]||{}).Depends, lo=major(/firmware \(>= ([\d.]+)\)/,d), hi=major(/firmware \(<= ([\d.]+)\)/,d);
      if(lo || hi) n.setAttribute("data-ios",lo+"-"+hi); else n.removeAttribute("data-ios");
    });
    each(".tile",function(n){ if(!best[n.getAttribute("data-id")]) n.parentNode.removeChild(n); });
    each(".ic",function(n){ if(!best[n.getAttribute("data-app")]) n.parentNode.removeChild(n); });
    sort(on);
  };
  var mine=/(?:iPhone|CPU) OS (\d+)_/.exec(navigator.userAgent), my=mine?+mine[1]:0;
  sort(my>=2 && my<=7?my:0);
})();
