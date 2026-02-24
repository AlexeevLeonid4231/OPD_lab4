;(function(){
  var sections=[].slice.call(document.querySelectorAll("[data-section]"))
  var navList=document.getElementById("nav-list")
  var navToggle=document.getElementById("nav-toggle")
  function load(k,def){try{var v=localStorage.getItem("lab4_"+k);return v?JSON.parse(v):def}catch(e){return def}}
  function save(k,val){localStorage.setItem("lab4_"+k,JSON.stringify(val))}
  function uid(){return Math.random().toString(36).slice(2)}
  function now(){return Date.now()}
  function initDefaults(){
    if(!load("role",null)) save("role",null)
    if(!load("expert",null)) save("expert",null)
    if(!load("respondent",null)) save("respondent",null)
    if(!load("respondents",null)) save("respondents",[])
    if(!load("results",null)) save("results",[])
  }
  function setRole(r){save("role",r);refreshRoleUI()}
  function getRole(){return load("role",null)}
  function setExpert(e){save("expert",e)}
  function getExpert(){return load("expert",null)}
  function setRespondent(r){save("respondent",r)}
  function getRespondent(){return load("respondent",null)}
  function getRespondents(){return load("respondents",[])}
  function setRespondents(arr){save("respondents",arr)}
  function addRespondent(obj){var arr=getRespondents();arr.push(obj);setRespondents(arr)}
  function getResults(){return load("results",[])}
  function setResults(arr){save("results",arr)}
  function addResult(rec){var arr=getResults();arr.push(rec);setResults(arr)}
  function showSection(id){sections.forEach(function(s){s.hidden=s.id!==id});history.replaceState(null,"","#"+id)}
  function refreshRoleUI(){
    var role=getRole()
    ;[].slice.call(document.querySelectorAll(".role-expert")).forEach(function(el){el.style.display=role==="expert"?"":"none"})
    ;[].slice.call(document.querySelectorAll(".role-respondent")).forEach(function(el){el.style.display=role==="respondent"?"":"none"})
  }
  navToggle.addEventListener("click",function(){navList.classList.toggle("show")})
  document.querySelectorAll("[data-link]").forEach(function(a){
    a.addEventListener("click",function(){
      var id=a.getAttribute("href").replace("#","")
      showSection(id)
      navList.classList.remove("show")
      if(id==="respondents")renderRespondents()
      if(id==="plan")renderPlan()
      if(id==="results-expert")renderResultsExpert()
      if(id==="results-me")renderResultsMe()
    })
  })
  document.getElementById("expert-login").addEventListener("submit",function(e){
    e.preventDefault()
    var name=document.getElementById("exp-name").value.trim()
    var email=document.getElementById("exp-email").value.trim()
    setExpert({id:uid(),name:name,email:email})
    setRole("expert")
    showSection("respondents")
  })
  document.getElementById("respondent-login").addEventListener("submit",function(e){
    e.preventDefault()
    var name=document.getElementById("resp-name").value.trim()
    var sex=document.getElementById("resp-sex").value
    var age=parseInt(document.getElementById("resp-age").value,10)
    var r={id:uid(),name:name,sex:sex,age:age}
    setRespondent(r)
    var list=getRespondents()
    if(!list.find(function(x){return x.name===r.name && x.age===r.age && x.sex===r.sex})){addRespondent(r)}
    setRole("respondent")
    showSection("run")
  })
  document.getElementById("add-respondent").addEventListener("submit",function(e){
    e.preventDefault()
    var name=document.getElementById("add-name").value.trim()
    var sex=document.getElementById("add-sex").value
    var age=parseInt(document.getElementById("add-age").value,10)
    var r={id:uid(),name:name,sex:sex,age:age}
    addRespondent(r)
    e.target.reset()
    renderRespondents()
    renderPlan()
  })
  function renderRespondents(){
    var wrap=document.getElementById("resp-list")
    var arr=getRespondents()
    wrap.innerHTML=arr.length?arr.map(function(r){return '<div>'+r.name+' • '+(r.sex==="M"?"М":"Ж")+' • '+r.age+' лет</div>'}).join(""):'<div class="muted">Список пуст</div>'
  }
  function groupStats(values){
    if(!values.length)return {mean:0,std:0}
    var mean=values.reduce(function(a,b){return a+b},0)/values.length
    var v=values.reduce(function(a,b){return a+(b-mean)*(b-mean)},0)/values.length
    return {mean:mean,std:Math.sqrt(v)}
  }
  function normalize(rec){
    var all=getResults().filter(function(r){
      if(r.mode!==rec.mode)return false
      if(rec.sex && r.sex!==rec.sex)return false
      if(rec.age!=null && r.age!=null){return Math.abs(r.age-rec.age)<=5}
      return true
    })
    var vals=all.map(function(r){return r.mean}).filter(function(x){return isFinite(x)&&x>0})
    var st=groupStats(vals)
    var z=st.std?((rec.mean-st.mean)/st.std):0
    var perc=vals.length?vals.filter(function(v){return v<=rec.mean}).length/vals.length*100:0
    return {z:z,percentile:Math.round(perc)}
  }
  function renderTable(recs,container){
    if(!recs.length){document.getElementById(container).innerHTML='<div class="muted">Нет данных</div>';return}
    var html='<table class="table"><thead><tr><th>Дата</th><th>Режим</th><th>Среднее, мс</th><th>Попаданий</th><th>Ошибок</th><th>Мин/мин</th><th>z</th><th>%</th></tr></thead><tbody>'
    html+=recs.map(function(r){
      var n=normalize(r)
      var badge=(Math.abs(n.z)<=0.5?'ok':Math.abs(n.z)<=1.5?'':'warn')
      return '<tr><td>'+new Date(r.ts).toLocaleString()+'</td><td>'+r.mode+'</td><td>'+r.mean+'</td><td>'+r.hits+'</td><td>'+r.falseStarts+'</td><td>'+(r.perMinute?r.perMinute.join(" | "):"-")+'</td><td><span class="badge '+badge+'">'+(Math.round(n.z*100)/100)+'</span></td><td>'+n.percentile+'%</td></tr>'
    }).join("")
    html+='</tbody></table>'
    document.getElementById(container).innerHTML=html
  }
  function renderResultsExpert(){
    var sel=document.getElementById("res-expert-respondent")
    var arr=getRespondents()
    sel.innerHTML=arr.map(function(r){return '<option value="'+r.id+'">'+r.name+'</option>'}).join("")
    document.getElementById("res-expert-refresh").onclick=function(){
      var rid=sel.value
      var mode=document.getElementById("res-expert-mode").value
      var chosen=getResults().filter(function(r){return r.resp===rid && r.mode===mode})
      renderTable(chosen,"res-expert-summary")
      var all=getResults().filter(function(r){return r.resp===rid})
      renderTable(all,"res-expert-all")
    }
  }
  function renderResultsMe(){
    var me=getRespondent()
    document.getElementById("res-me-refresh").onclick=function(){
      var mode=document.getElementById("res-me-mode").value
      var mine=getResults().filter(function(r){return me && r.resp===me.id && r.mode===mode})
      renderTable(mine,"res-me-summary")
      var all=getResults().filter(function(r){return me && r.resp===me.id})
      renderTable(all,"res-me-all")
    }
  }
  var arena=document.getElementById("arena")
  var zoneEl=document.getElementById("zone")
  var ball=document.getElementById("ball")
  var ball2=document.getElementById("ball2")
  var ball3=document.getElementById("ball3")
  var startBtn=document.getElementById("start")
  var stopBtn=document.getElementById("stop")
  var statusEl=document.getElementById("status")
  var progressBar=document.getElementById("progress-bar")
  var live=document.getElementById("live-stats")
  function w(){return arena.clientWidth}
  function h(){return arena.clientHeight}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
  var audioCtx=null
  function beep(freq,sec,vol){
    try{
      audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)()
      var o=audioCtx.createOscillator()
      var g=audioCtx.createGain()
      o.type="sine";o.frequency.setValueAtTime(freq||880,audioCtx.currentTime)
      o.connect(g);g.connect(audioCtx.destination)
      g.gain.setValueAtTime(vol||0.2,audioCtx.currentTime)
      o.start();o.stop(audioCtx.currentTime+(sec||0.1))
    }catch(e){}
  }
  var run={mode:"simple",duration:120000,showTime:true,perMinute:true,zoneW:60,speed0:220,speedAdd:40,speedPeriod:30000,speedTimes:5}
  var anim={raf:0,startTs:0,elapsed:0,last:0,phase:0,fs:false}
  var obj=[{x:0,y:0,s:0,target:true},{x:0,y:0,s:0,target:false},{x:0,y:0,s:0,target:false}]
  var inWindow=false,answered=false,enterTs=0,fsCooldownUntil=0
  var stats={hits:0,falseStarts:0,rt:[],perMinute:[]}
  function resetStats(){stats={hits:0,falseStarts:0,rt:[],perMinute:[]}}
  function perMinuteTick(ms){var m=Math.floor(ms/60000);stats.perMinute[m]=stats.perMinute[m]||0}
  function setZoneWidth(px){zoneEl.style.width=px+"px";zoneEl.style.left="50%"}
  function setupObjects(){
    var midY=h()/2
    obj[0].x=0;obj[0].y=midY;obj[0].s=run.speed0;obj[0].target=true
    obj[1].x=0;obj[1].y=midY-50;obj[1].s=run.mode==="complex"?run.speed0*0.9:0;obj[1].target=false
    obj[2].x=0;obj[2].y=midY+50;obj[2].s=run.mode==="complex"?run.speed0*1.1:0;obj[2].target=false
    ball.style.display="";ball2.style.display=run.mode==="complex"?"":"none";ball3.style.display=run.mode==="complex"?"":"none"
  }
  function placeBall(el,x,y){el.style.left=x+"px";el.style.top=y+"px"}
  function zoneBounds(){var rect=arena.getBoundingClientRect();var z=zoneEl.getBoundingClientRect();return {l:z.left-rect.left,r:z.right-rect.left}}
  function startRun(){
    var mins=clamp(parseInt(document.getElementById("minutes").value,10)||2,2,45)
    run.duration=mins*60000
    run.mode=document.getElementById("mode").value
    run.showTime=document.getElementById("show-time").checked
    run.perMinute=document.getElementById("per-minute").checked
    run.zoneW=clamp(parseInt(document.getElementById("zone-width").value,10)||60,30,150)
    run.speed0=clamp(parseInt(document.getElementById("speed0").value,10)||220,50,800)
    run.speedAdd=clamp(parseInt(document.getElementById("speedAdd").value,10)||0,0,400)
    run.speedPeriod=clamp(parseInt(document.getElementById("speedPeriod").value,10)||30,5,300)*1000
    run.speedTimes=clamp(parseInt(document.getElementById("speedTimes").value,10)||0,0,100)
    setZoneWidth(run.zoneW)
    resetStats()
    answered=false;inWindow=false;enterTs=0
    anim.startTs=now();anim.elapsed=0;anim.last=anim.startTs;anim.phase=0;anim.fs=false
    setupObjects()
    startBtn.disabled=true;stopBtn.disabled=false
    statusEl.textContent="Запущено"
    live.textContent=""
    loop()
  }
  function stopRun(done){
    cancelAnimationFrame(anim.raf)
    startBtn.disabled=false;stopBtn.disabled=true
    ball.style.left="0px";ball2.style.left="0px";ball3.style.left="0px"
    var r=getRespondent()
    if(done){
      var mean=stats.rt.length?Math.round(stats.rt.reduce(function(a,b){return a+b},0)/stats.rt.length):0
      var rec={id:uid(),resp:r?r.id:null,mode:run.mode,mean:mean,hits:stats.hits,falseStarts:stats.falseStarts,perMinute:stats.perMinute.slice(),ts:now(),sex:r?r.sex:null,age:r?r.age:null,config:{duration:run.duration,zone:run.zoneW,speed0:run.speed0,add:run.speedAdd,period:run.speedPeriod,times:run.speedTimes}}
      addResult(rec)
      statusEl.textContent="Завершено • Среднее: "+mean+" мс, попаданий: "+stats.hits+", ошибок: "+stats.falseStarts
    }else{
      statusEl.textContent="Остановлено"
    }
  }
  function applyAcceleration(t){
    if(run.speedAdd<=0||run.speedTimes<=0)return
    var k=Math.min(run.speedTimes,Math.floor(t/run.speedPeriod))
    var s=run.speed0+run.speedAdd*k
    obj.forEach(function(o){if(o.target||run.mode==="complex"){o.s=s*(o===obj[1]?0.9:o===obj[2]?1.1:1)}})
  }
  function checkWindow(){
    var zb=zoneBounds()
    var x=obj[0].x
    var inside=x>=zb.l && x<=zb.r
    if(inside && !inWindow){inWindow=true;enterTs=now();answered=false;beep(660,0.05,0.08)}
    if(!inside && inWindow){inWindow=false;answered=false}
  }
  function flashFalseStart(){
    var overlay=document.createElement("div")
    overlay.className="fs-overlay"
    overlay.textContent="Фальстарт"
    arena.appendChild(overlay)
    setTimeout(function(){overlay.remove()},600)
  }
  function falseStart(){
    stats.falseStarts++
    statusEl.textContent="Фальстарт — окно перегенерировано"
    beep(220,0.12,0.25)
    answered=false
    inWindow=false
    enterTs=0
    fsCooldownUntil=now()+600
    flashFalseStart()
  }
  function registerHit(rt){
    stats.hits++
    stats.rt.push(rt)
    var t=anim.elapsed
    perMinuteTick(t)
    var idx=Math.floor(t/60000)
    stats.perMinute[idx]=(stats.perMinute[idx]||0)+1
    statusEl.textContent="Попадание: "+rt+" мс"
  }
  function onAction(){
    if(now()<fsCooldownUntil){return}
    if(run.mode==="simple"){
      if(!inWindow){falseStart();return}
      if(answered)return
      answered=true
      var rt=now()-enterTs
      registerHit(rt)
    }else{
      var zb=zoneBounds()
      var targetIn=obj[0].x>=zb.l && obj[0].x<=zb.r
      var distractorIn=(obj[1].s>0 && obj[1].x>=zb.l && obj[1].x<=zb.r) || (obj[2].s>0 && obj[2].x>=zb.l && obj[2].x<=zb.r)
      if(targetIn){
        if(answered)return
        answered=true
        var rt2=now()-enterTs
        registerHit(rt2)
      }else if(distractorIn || !targetIn){
        falseStart()
      }
    }
  }
  document.addEventListener("keydown",function(e){if(e.code==="Space"){onAction()}})
  arena.addEventListener("click",function(ev){
    var rect=arena.getBoundingClientRect()
    var x=ev.clientX-rect.left
    var z=zoneBounds()
    if(x>=z.l && x<=z.r){onAction()}
  })
  function loop(){
    anim.raf=requestAnimationFrame(loop)
    var t=now()
    var dt=(t-anim.last)/1000
    anim.last=t
    anim.elapsed=t-anim.startTs
    applyAcceleration(anim.elapsed)
    obj.forEach(function(o,i){
      if(o.s<=0)return
      o.x+=o.s*dt
      if(o.x>w()+20)o.x=-20
    })
    placeBall(ball,obj[0].x,obj[0].y)
    placeBall(ball2,obj[1].x,obj[1].y)
    placeBall(ball3,obj[2].x,obj[2].y)
    checkWindow()
    var p=clamp(anim.elapsed/run.duration,0,1)
    progressBar.style.width=(p*100)+"%"
    if(run.showTime){
      var remain=Math.max(0,run.duration-anim.elapsed)
      var mm=Math.floor(remain/60000);var ss=Math.floor((remain%60000)/1000)
      statusEl.textContent="Осталось: "+String(mm).padStart(2,"0")+":"+String(ss).padStart(2,"0")
    }
    if(run.perMinute){
      var curMin=Math.floor(anim.elapsed/60000)
      var arr=stats.perMinute.map(function(v,i){return (v||0)+(i===curMin?0:0)})
      live.textContent="По минутам: "+(stats.perMinute.length?stats.perMinute.map(function(v,i){return i+1+":"+(v||0)}).join(" | "):"—")
    }
    if(anim.elapsed>=run.duration){stopRun(true)}
  }
  startBtn.addEventListener("click",function(){startRun()})
  stopBtn.addEventListener("click",function(){stopRun(false)})
  function renderPlan(){
    var sel=document.getElementById("plan-respondent")
    var arr=getRespondents()
    sel.innerHTML=arr.map(function(r){return '<option value="'+r.id+'">'+r.name+'</option>'}).join("")
  }
  document.getElementById("make-link").addEventListener("click",function(){
    var rid=document.getElementById("plan-respondent").value
    var modes=[].slice.call(document.getElementById("plan-modes").selectedOptions).map(function(o){return o.value})
    var base=location.origin+location.pathname
    var link=base+"?invite=1&rid="+encodeURIComponent(rid)+"&modes="+encodeURIComponent(modes.join(","))
    document.getElementById("invite-link").value=link
  })
  function tryInvite(){
    var url=new URL(location.href)
    if(url.searchParams.get("invite")){
      var rid=url.searchParams.get("rid")
      var arr=getRespondents()
      var r=arr.find(function(x){return x.id===rid})
      if(r){setRespondent(r);setRole("respondent")}
      var modes=(url.searchParams.get("modes")||"simple").split(",")
      showSection("run")
      ;(function runSeq(i){
        if(i>=modes.length)return
        document.getElementById("mode").value=modes[i]
        startRun()
        var check=setInterval(function(){
          if(startBtn.disabled===false){clearInterval(check);runSeq(i+1)}
        },500)
      })(0)
    }
  }
  function bootstrap(){
    initDefaults()
    refreshRoleUI()
    var hash=location.hash.replace("#","")||"home"
    showSection(hash)
    tryInvite()
  }
  bootstrap()
})()
