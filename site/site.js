// Written in old JavaScript on purpose: iOS 4's Safari runs this too.
(function(){
  function $(id){ return document.getElementById(id); }
  function each(sel,fn){ var l=document.querySelectorAll(sel); for(var i=0;i<l.length;i++) fn(l[i]); }

  // ---- the phone: slide to start iOS 3 ----
  var phone=$("phone"), track=$("track"), knob=$("knob"), hint=$("hint"), caption=$("caption");
  var MIN=2, MAX=219, left=MIN, startX=0, startLeft=MIN, dragging=false, busy=false, timers=[];

  function setLeft(x){
    left=x; knob.style.left=x+"px";
    var o=1-(x-MIN)/70; hint.style.opacity=o<0?0:o;
  }
  function scale(){ var r=track.getBoundingClientRect(); return (r.right-r.left)/284 || 1; }
  function pos(e){ return e.touches && e.touches.length ? e.touches[0].clientX : e.clientX; }
  function later(fn,ms){ timers.push(setTimeout(fn,ms)); }

  function start(){
    if(busy) return;
    busy=true; knob.className="snap"; setLeft(MAX);
    later(function(){ phone.className="boot"; caption.innerHTML="Starting iOS 3."; },300);
    later(function(){ phone.className="on"; caption.innerHTML="That's iOS 3. Press Home to go back."; },1500);
  }
  function reset(){
    if(!busy) return;
    while(timers.length) clearTimeout(timers.pop());
    busy=false; phone.className=""; knob.className="snap"; setLeft(MIN);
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
