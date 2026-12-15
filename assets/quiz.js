(function(){
  var Q = window.QUESTIONS || [];
  var stage = document.getElementById('stage');
  var counter = document.getElementById('counter');
  var bar = document.getElementById('bar');
  var timerEl = document.getElementById('timer');
  var state = {mode:null, list:[], i:0, answered:0, correct:0, wrong:[], t0:0, timerId:null};

  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function el(tag, cls, txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}

  function start(mode){
    var f = document.getElementById('unitFilter');
    var u = f ? f.value : 'all';
    var tf = document.getElementById('topicFilter');
    var topic = tf ? tf.value : 'all';
    var pool = Q;
    if(topic !== 'all' && window.TOPIC_UNITS && window.TOPIC_UNITS[topic]){
      var allowed = window.TOPIC_UNITS[topic].map(String);
      pool = pool.filter(function(q){return allowed.indexOf(String(q.u)) !== -1;});
    }
    if(u !== 'all'){ pool = pool.filter(function(q){return String(q.u) === u;}); }
    if(!pool.length) return;
    state = {mode:mode, list: mode==='exam' ? shuffle(pool).slice(0,30) : shuffle(pool), i:0, answered:0, correct:0, wrong:[], t0:Date.now(), timerId:null};
    stage.innerHTML='';
    if(mode==='exam'){
      var left = 40*60;
      timerEl.textContent = '40:00';
      state.timerId = setInterval(function(){
        left--; var m=Math.floor(left/60), s=left%60;
        timerEl.textContent = m+':'+(s<10?'0':'')+s;
        if(left<=0){clearInterval(state.timerId); finish();}
      },1000);
    } else { timerEl.textContent=''; }
    render();
  }

  function render(){
    if(state.i >= state.list.length){ finish(); return; }
    var q = state.list[state.i];
    stage.innerHTML='';
    counter.textContent = 'שאלה ' + (state.i+1) + ' מתוך ' + state.list.length + (q.ut ? ' · ' + q.ut : '');
    bar.style.width = (state.i/state.list.length*100) + '%';

    var box = el('div','');
    box.appendChild(el('p','qtext', q.q));
    var ul = el('ul','opts');
    q.o.forEach(function(text, idx){
      var b = el('button','opt');
      b.type='button';
      b.appendChild(el('span','k', 'אבגד'[idx] + '.'));
      b.appendChild(el('span','', text));
      b.addEventListener('click', function(){ answer(idx, q, ul); });
      ul.appendChild(b);
    });
    box.appendChild(ul);
    stage.appendChild(box);
  }

  function answer(idx, q, ul){
    if(ul.getAttribute('data-locked')==='1') return;
    ul.setAttribute('data-locked','1');
    var btns = ul.querySelectorAll('.opt');
    btns.forEach(function(b,i){
      if(i===q.c) b.setAttribute('data-state','correct');
      else if(i===idx) b.setAttribute('data-state','wrong');
      else b.setAttribute('data-state','muted');
      b.disabled = true;
    });
    state.answered++;
    if(idx===q.c) state.correct++; else state.wrong.push(q);

    if(state.mode==='practice'){
      var ex = el('div','explain');
      ex.appendChild(el('span','tag', idx===q.c ? 'נכון' : 'לא נכון'));
      ex.appendChild(el('span','', q.e));
      if(q.flag){
        var fl = el('div','label','נקודה שהמרצה הדגיש');
        fl.style.marginTop='10px';
        ex.appendChild(fl);
      }
      if(q.src){
        var la1 = document.createElement('a');
        la1.href = q.src;
        la1.className = 'btn ghost';
        la1.textContent = 'להרצאה המלאה';
        la1.style.marginTop='12px';
        la1.style.display='inline-block';
        ex.appendChild(la1);
      }
      stage.appendChild(ex);
      var next = el('button','btn', state.i===state.list.length-1 ? 'לסיכום' : 'לשאלה הבאה ←');
      next.style.marginTop='18px';
      next.addEventListener('click', function(){ state.i++; render(); });
      stage.appendChild(next);
    } else {
      var next2 = el('button','btn', state.i===state.list.length-1 ? 'לסיום' : 'הבא ←');
      next2.style.marginTop='18px';
      next2.addEventListener('click', function(){ state.i++; render(); });
      stage.appendChild(next2);
    }
  }

  function finish(){
    if(state.timerId) clearInterval(state.timerId);
    var total = state.list.length;
    var pct = total ? Math.round(state.correct/total*100) : 0;
    stage.innerHTML='';
    counter.textContent = 'סוף';
    bar.style.width='100%';
    var wrap = el('div','');
    wrap.appendChild(el('div','score', pct + '%'));
    wrap.appendChild(el('p','', 'ענית נכון על ' + state.correct + ' מתוך ' + total + ' שאלות.'));
    stage.appendChild(wrap);
    if(state.wrong.length){
      var h = el('h3','', 'מה לחזור עליו');
      h.style.marginTop='26px';
      stage.appendChild(h);
      state.wrong.forEach(function(q){
        var d = el('div','note');
        d.appendChild(el('div','label', q.ut || ''));
        var p = el('p','', q.q);
        p.style.fontWeight='600';
        d.appendChild(p);
        var a = el('p','', 'התשובה הנכונה: ' + q.o[q.c]);
        d.appendChild(a);
        d.appendChild(el('p','', q.e));
        if(q.src){
          var la2 = document.createElement('a');
          la2.href = q.src;
          la2.textContent = 'להרצאה המלאה';
          la2.style.fontSize='14px';
          d.appendChild(la2);
        }
        stage.appendChild(d);
      });
    }
    var again = el('button','btn ghost','עוד סיבוב');
    again.style.marginTop='22px';
    again.addEventListener('click', function(){ location.reload(); });
    stage.appendChild(again);
  }

  document.addEventListener('DOMContentLoaded', function(){
    try{
    var sp = new URLSearchParams(location.search);
    var pu = sp.get('u'), pm = sp.get('mode');
    var uf = document.getElementById('unitFilter');
    if(pu && uf){
      for(var oi=0; oi<uf.options.length; oi++){ if(uf.options[oi].value === pu){ uf.value = pu; break; } }
    }
    if(pm === 'practice' && pu){ setTimeout(function(){ start('practice'); }, 60); }
  }catch(e){}

  var p = document.getElementById('startPractice');
    var e = document.getElementById('startExam');
    if(p) p.addEventListener('click', function(){ start('practice'); });
    if(e) e.addEventListener('click', function(){ start('exam'); });
  });
})();
