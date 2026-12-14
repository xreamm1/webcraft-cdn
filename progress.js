(function () {
  'use strict';
  var root = document.getElementById('boot');
  var stage = document.getElementById('stage');
  if (!root || !stage) return;
  function add(tag, name, parent, text) {
    var el = document.createElement(tag);
    el.className = name;
    el.textContent = text || '';
    if (parent) parent.appendChild(el);
    else root.insertBefore(el,stage);
    return el;
  }
  var pct = add('div','percentage');
  var grid = add('div','stages');
  var rows = [];
  for (var i=0;i<5;i++) {
    rows.push([add('span','name',grid),add('progress','',grid),add('span','bytes',grid)]);
  }
  var detail = add('div','device',root);
  var credit = add('div','credit',root,'ported by xreamm');
  var platform = (navigator.deviceMemory ? navigator.deviceMemory+'+ GB · ' : '') +
    (navigator.hardwareConcurrency || '?')+' cores';
  var stats = new URLSearchParams(location.search).get('stats')!=='0';
  if (!stats) grid.hidden=detail.hidden=true;
  var logBox = add('div','boot-log',root);
  logBox.setAttribute('role','log');
  logBox.setAttribute('aria-label','Loading log');
  var previous = '';
  var lastUpdate = -1;
  function log(message, failed) {
    if(root.hidden || root.classList.contains('gone') || !message || message===previous) return;
    previous=message;
    var row=add('div',failed?'problem':'entry',logBox);
    add('time','',row,new Date().toTimeString().slice(0,8));
    add('span','',row,String(message).slice(0,180));
    while(logBox.childElementCount>5) logBox.firstChild.remove();
  }
  window.webcraftLog=log;
  log('Starting WebCraft');
  var stageObserver = new MutationObserver(function(){
    if (root.classList.contains('gone')) {
      stageObserver.disconnect();
      window.removeEventListener('error',onError);
      return;
    }
    log(stage.textContent,root.classList.contains('failed'));
  });
  function onError(event){log(event.message || 'Loading failed',true);}
  window.addEventListener('error',onError);
  stageObserver.observe(stage,{childList:true,subtree:true,characterData:true});
  stageObserver.observe(root,{attributes:true,attributeFilter:['class']});
  function paint() {
    var n = Math.round(Number(root.getAttribute('aria-valuenow'))||0);
    pct.textContent = n+'%';
    pct.style.backgroundPosition = (-50*n)+'px 0';
  }
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['aria-valuenow']});
  paint();
  window.webcraftLoading = function(names,values,labels,mode) {
    for(var j=0;j<5;j++) {
      var line = rows[j];
      if (values[j]===1 && line[1].value<1) log(names[j]+' · done');
      line[0].textContent=names[j];
      line[0].className='name '+(values[j]===1?'done':values[j]>0?'active':'');
      line[1].value=values[j];
      line[2].textContent=labels[j]||'';
    }
    detail.textContent=(/Mobi/i.test(navigator.userAgent)?'Phone':'Computer')+' — '+platform+' — '+mode;
  };
  window.webcraftLoading(['module','archives','scripts','indexes','host boot'],[0,0,0,0,0],[],'WebCraft · Java 26.3');
})();
