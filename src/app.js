const $=id=>document.getElementById(id)
const show=(id,yes)=>$(id).hidden=!yes
function node(tag,text,parent,cls){
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  parent.append(n)
  return n
}
function button(text,fn,parent=$('content'),cls=''){
  const n=node('button',text,parent,cls)
  n.onclick=fn
  return n
}
function notice(message='',warn=false){
  show('notice',!!message)
  $('notice').textContent=message
  $('notice').className=warn?'warn':''
}
function dialog(title,template){
  $('dialogTitle').textContent=title
  const root=$('content')
  root.replaceChildren()
  if(template)root.append($(template).content.cloneNode(true))
  if(!$('modal').open)$('modal').showModal()
  return root
}
function dismiss(){$('modal').close()}
$('close').onclick=dismiss
$('guide').onclick=()=>dialog('Using Keyplane','help')
$('licenseButton').onclick=()=>dialog('Credits & license','credits')
async function copy(el,text){
  try{await navigator.clipboard.writeText(text);el.textContent='Copied'}
  catch{el.textContent='Select the text above and press Ctrl+C'}
}
function download(name,value){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function loadJSON(fn){
  const input=$('file')
  input.value=''
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    try{
      if(file.size>2000000)throw Error('File too large.')
      await fn(JSON.parse(await file.text()))
    }catch(e){const root=dialog('Could not open file');node('p',e.message,root)}
  }
  input.click()
}
let board=example(),link=null,busy=false,edit=false,matrix=false,layer=1,selected=null
let saved=false,reference=null,historyStack=[],armed=null
const chart=new Map()
function testerLabel(k,full=false){return k===999?'Fn':legend(k,null,full)}
function labelOf(i,full=false){
  if(!edit)return testerLabel(i,full)
  const k=board.layers[layer][i]
  if(!full&&k===1)return '▽'
  if(!full&&k===0)return '—'
  return legend(k,board,full)
}
function position(i){return 'Row '+Math.floor(i/board.cols)+' · Col '+i%board.cols}
function paint(){
  const grid=$('board')
  grid.replaceChildren()
  let g=template($('size').value)
  if(edit)g=matrix||!board.geometry.length?range(board.cols*board.rows).map(i=>[i,i%board.cols,Math.floor(i/board.cols),1,1]):board.geometry
  const x0=Math.min(...g.map(a=>a[1])),y0=Math.min(...g.map(a=>a[2]))
  const w=Math.max(...g.map(a=>a[1]+a[3]))-x0,h=Math.max(...g.map(a=>a[2]+a[4]))-y0
  $('frame').style.minWidth=Math.max(350,w*39)+'px'
  grid.style.aspectRatio=w+' / '+h
  for(const [i,x,y,width,height] of g){
    const k=edit?board.layers[layer][i]:i
    const label=labelOf(i),isFn=edit?k>=fnBase(board)&&k<fnBase(board)+32:k===999
    const text=label.length>6*width?label.slice(0,Math.max(3,Math.floor(5*width)))+'…':label
    const el=button(null,()=>pick(i),grid,'key')
    el.dataset.key=i
    el.style.cssText='left:'+100*(x-x0)/w+'%;top:'+100*(y-y0)/h+'%;width:'+100*width/w+'%;height:'+100*height/h+'%'
    const full=(edit?position(i)+' · ':'')+labelOf(i,true)
    el.title=full
    el.setAttribute('aria-label',full)
    if(k===41||isFn||(!edit&&k===40))el.classList.add('accent')
    else if(k<2)el.classList.add('dim')
    else if(k!==44&&(k>=224||k>=40&&k<=43||k>=57&&k<=82||k===101))el.classList.add('mod')
    if(label.length>1)el.classList.add('small')
    if(label.length/width>4)el.classList.add('tiny')
    const cap=node('span',text,el)
    if(edit&&layer>0&&board.layers[0][i]&&w<=23){
      const base=legend(board.layers[0][i],board)
      el.title+=' · Layer 0 '+base
      node('small',base,cap)
    }
  }
  mark()
}
function mark(){
  for(const key of $('board').children) key.classList.toggle('selected',Number(key.dataset.key)===(edit?selected:armed))
}
function pick(i){
  if(busy)return
  if(edit){selected=i;renderSelection();$('editor').scrollIntoView({block:'nearest'})}
  else{
    armed=i===999?null:i
    $('combo').textContent=armed===null?'Fn is usually local to your keyboard':'Press Fn + '+testerLabel(i,true)
    $('instructions').textContent=armed===null?'Choose the other key in the combination, then press both keys together.':'The next signal will go in your chart. If nothing arrives, choose No signal.'
    show('capture',armed!==null)
  }
  mark()
}
function stopCapture(){
  armed=null
  $('combo').textContent='Check an Fn combination'
  $('instructions').textContent='Click a key above, then hold Fn and press that key on your keyboard.'
  show('capture',false)
  mark()
}
function renderChart(){
  $('chart').replaceChildren()
  $('export').disabled=!chart.size
  for(const [k,v] of chart){
    const entry=node('div',null,$('chart'),'entry')
    node('b','Fn + '+testerLabel(k,true),entry)
    node('span','→  '+v,entry)
    button('Remove',()=>{chart.delete(k);renderChart()},entry,'link')
  }
}
function finishCapture(text){
  if(armed===null)return
  chart.set(armed,text)
  stopCapture()
  renderChart()
}
$('nothing').onclick=()=>finishCapture('No signal observed')
$('cancel').onclick=stopCapture
$('export').onclick=()=>download('Fn-chart.json',Object.fromEntries([...chart].map(([k,v])=>['Fn + '+testerLabel(k,true),v])))
$('size').onchange=()=>{stopCapture();paint();$('size').blur()}
const clearPressed=()=>document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'))
window.addEventListener('blur',clearPressed)
function highlight(e,down){
  const k=codes.get(e.code)||codes.get(e.key)
  if(k)$('board').querySelector('[data-key="'+k+'"]')?.classList.toggle('active',down)
}
window.addEventListener('keyup',e=>{
  highlight(e,false)
  if(!edit&&!$('modal').open&&armed!==null&&['Control','Shift','Alt','Meta','AltGraph'].includes(e.key)){
    finishCapture(codes.has(e.code)?testerLabel(codes.get(e.code),true):e.key)
  }
})
window.addEventListener('keydown',e=>{
  if(edit||$('modal').open||e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return
  if(e.repeat){e.preventDefault();return}
  if(e.key==='Tab'&&armed===null){$('signal').textContent='Tab';$('eventCode').textContent='Tab moves focus between controls.';highlight(e,true);return}
  if((e.key==='Enter'||e.key===' ')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&armed===null)return
  if(e.ctrlKey||e.metaKey||e.altKey){
    if(armed===null&&['KeyR','KeyL','KeyW','KeyT','KeyC','Tab'].includes(e.code))return
  }
  e.preventDefault()
  highlight(e,true)
  const k=codes.get(e.code)||codes.get(e.key)
  const name=k?testerLabel(k,true):(e.key||e.code||'Unknown')
  const mods=[e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.metaKey?'Win':''].filter(Boolean)
  const mod=['Control','Shift','Alt','Meta','AltGraph','Fn'].includes(e.key)
  const result=mod?name:[...mods,name].join(' + ')
  $('signal').textContent=result
  $('eventCode').textContent='Code '+(e.code||'unavailable')+'  ·  Key '+(e.key===' '?'Space':e.key)
  if(!mod)finishCapture(result)
})
function render(){
  $('testTab').setAttribute('aria-pressed',!edit)
  $('editTab').setAttribute('aria-pressed',edit)
  for(const id of ['actions','editor','layerTools'])show(id,edit)
  show('tester',!edit);show('size',!edit);show('demo',board.sample)
  if(edit){
    show('view',!!board.geometry.length)
    $('view').textContent=matrix?'Keyboard view':'Matrix view'
    show('backup',!board.sample);show('restore',!board.sample)
    $('layers').replaceChildren()
    const baseFn=new Set(board.layers[0].map(k=>k-fnBase(board)).filter(n=>n>0&&n<board.layers.length))
    board.layers.forEach((a,l)=>{
      const b=button('Layer '+l+(baseFn.has(l)?' · Fn':''),()=>{if(!busy){layer=l;render()}},$('layers'))
      b.setAttribute('aria-pressed',l===layer)
    })
    const fn=new Set(board.layers[layer].map(k=>k-fnBase(board)).filter(v=>v>=0&&v<board.layers.length))
    $('layerNote').textContent=(fn.size?[...fn].map(n=>'Fn '+n+' opens layer '+n+' while held.').join(' '):'▽ uses the next active layer below.  — is disabled.')+
      (matrix||!board.geometry.length?' Electrical matrix · some positions may be unused.':' Default layout · verify positions before writing.')
    renderSelection()
  }
  paint()
}
function switchTab(mode){
  if(busy)return
  if(board.sample&&$('notice').textContent.startsWith('Sample only'))notice()
  stopCapture()
  edit=mode
  render()
}
$('testTab').onclick=()=>switchTab(false)
$('editTab').onclick=()=>switchTab(true)
$('view').onclick=()=>{if(!busy){matrix=!matrix;selected=null;render()}}
function choices(){
  const groups=[
    ['Layer behavior',[1,0,...range(board.layers.length).filter(l=>l>layer).map(l=>fnBase(board)+l)]],
    ['Function keys',[...range(12,58),...range(12,104)]],
    ['Media & brightness',[...range(8,168),177,178,187,188,189,190]],
    ['Editing & navigation',[40,41,42,43,44,57,...range(13,70),101]],
    ['Modifiers',range(8,224)],['Letters & numbers',range(36,4)],
    ['Symbols',range(12,45)],['Number pad',range(17,83)]
  ]
  return groups
}
function allowed(v){return choices().some(([,a])=>a.includes(v))}
function renderSelection(){
  show('editHint',selected===null)
  show('settings',selected!==null)
  show('undo',historyStack.length>0)
  $('reminder').textContent=reference?'Backup open · select a position to compare it with the current binding.':''
  if(selected===null)return
  const old=board.layers[layer][selected]
  $('coordinates').textContent='Layer '+layer+' · '+position(selected)
  $('binding').textContent=legend(old,board,true)
  $('detail').textContent='Keycode 0x'+hex(old)+(layer>0?'  ·  Layer 0 is '+legend(board.layers[0][selected],board,true):'')
  const sel=$('assignment')
  sel.replaceChildren(new Option('Choose a binding…',''))
  for(const [name,a] of choices()){
    const group=node('optgroup',null,sel)
    group.label=name
    a.forEach(k=>group.append(new Option(legend(k,board,true),k)))
  }
  if(reference){
    const v=reference.layers[layer][selected]
    $('reminder').textContent='Backup value · '+legend(v,board,true)
    if(v===old)$('reminder').textContent+=' (matches)'
    else if(allowed(v))sel.value=String(v)
    else $('reminder').textContent+=' · This custom value can only be restored with session Undo.'
  }
  sel.onchange=()=>{$('apply').disabled=sel.value===''||Number(sel.value)===old}
  sel.onchange()
  $('apply').textContent=board.sample?'Try change':'Review change'
}
function backup(){
  const {id,name,version,rows,cols,layers}=board
  download('Keyplane-'+id.replace(':','-')+'-'+Date.now()+'.json',{format:'Keyplane-1',id,name,version,rows,cols,layers})
  saved=true
}
$('backup').onclick=backup
$('restore').onclick=()=>{
  if(reference){reference=null;$('restore').textContent='Open backup';renderSelection();return}
  loadJSON(ref=>{
    if(board.sample||ref.format!=='Keyplane-1'||!['id','name','version','rows','cols'].every(k=>ref[k]===board[k])||
      !Array.isArray(ref.layers)||ref.layers.length!==board.layers.length||
      !ref.layers.every(a=>Array.isArray(a)&&a.length===board.cols*board.rows&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=65535)))
      throw Error('Choose a Keyplane backup from this keyboard with the same firmware protocol and layer dimensions.')
    reference=ref
    $('restore').textContent='Close backup'
    renderSelection()
  })
}
function lock(state){
  busy=state
  $('connect').disabled=$('identify').disabled=state
  $('editor').inert=$('layerTools').inert=$('actions').inert=$('board').inert=state
}
function review(l,i,value,undo=false){
  if(busy||i===null||(!undo&&!allowed(value)))return
  const old=board.layers[l][i]
  if(value===old)return
  const current=board,session=link
  async function commit(){
    if(board!==current||link!==session||busy||board.layers[l][i]!==old)return
    dismiss()
    lock(true)
    try{
      if(!board.sample){
        notice('Writing one key and checking the result…')
        await session.write(l,i,old,value)
        if(session!==link)return
      }
      board.layers[l][i]=value
      if(undo)historyStack.pop()
      else historyStack.push({l,i,old})
      layer=l;selected=i
      if(!board.geometry.some(a=>a[0]===i))matrix=true
      reference=null;$('restore').textContent='Open backup'
      notice((board.sample?'Sample only · ':'Saved and verified · ')+'Layer '+l+' · '+legend(old,board,true)+' → '+legend(value,board,true))
      render()
    }catch(e){
      if(session===link)await disconnect(e.message+' The saved state is uncertain. Reconnect and check this position before retrying.')
    }finally{lock(false)}
  }
  if(board.sample)return commit()
  const root=dialog(undo?'Undo this binding?':'Write one key to the keyboard?')
  node('p',board.name+' · '+board.id+' · Layer '+l+' · '+position(i),root)
  node('pre',legend(old,board,true)+' (0x'+hex(old)+')  →  '+legend(value,board,true)+' (0x'+hex(value)+')',root)
  node('p','This changes the saved keymap on your USB keyboard. Release all keys first. Confirm the position and keep the cable connected until verification finishes.',root)
  if(old>=256||value===0||value===1||value>=256)
    node('p','Changing a layer switch, custom code or disabled position can affect access to other keys. Keep another way to reach each layer you use.',root)
  if(!allowed(old))node('p','The old code is outside the assignment list. Only session Undo can write it back here.',root)
  if(!saved){
    node('p','Download the current keymap and keep it before the first write.',root)
    const dl=button('Save backup',()=>{backup();dl.textContent='Download requested';dl.disabled=true;write.disabled=false},root)
  }
  const write=button('Write key',commit,root,'primary')
  write.disabled=!saved
  button('Cancel',dismiss,root)
}
$('apply').onclick=()=>{if($('assignment').value!=='')review(layer,selected,Number($('assignment').value))}
$('undo').onclick=()=>{const last=historyStack.at(-1);if(last)review(last.l,last.i,last.old,true)}
function reset(b){
  board=b
  matrix=false;reference=null;historyStack=[];saved=false;selected=null
  layer=board.sample?1:0
  if(board.name==='Melody96 RGB')$('size').value='96'
  $('restore').textContent='Open backup'
  $('connect').textContent=board.sample?'Connect keyboard':'Disconnect'
  $('product').textContent=board.sample?'No keyboard connected':board.name
  $('subtitle').textContent=board.sample?'Connect over USB to read saved layers. You can test keys now.':
    board.id+'  ·  VIA '+board.version+'  ·  '+board.layers.length+' layers  ·  '+board.rows+' × '+board.cols+' matrix'
  stopCapture()
  edit=!board.sample
  render()
}
async function disconnect(message=''){
  const old=link
  link=null
  dismiss()
  reset(example())
  notice(message,!!message)
  await old?.close()
}
function diagnose(d,why){
  const root=$('diagnostic')
  root.replaceChildren()
  const text=describe(d)+(why?'\n'+why:'')
  node('pre',text,root)
  const c=button('Copy details',()=>copy(c,text),root)
  node('p','No serial number is included.',root)
}
function identify(d,why){
  dialog('Identify your keyboard','windows')
  $('copyCmd').onclick=()=>copy($('copyCmd'),$('command').textContent)
  $('choose').onclick=()=>choose(false)
  if(d)diagnose(d,why)
  if(!navigator.hid){
    $('choose').disabled=true
    node('p','WebHID is unavailable. Open the downloaded HTML in desktop Chrome or Edge, or use the command below.',$('diagnostic'))
  }
}
$('identify').onclick=()=>identify(link?.d)
async function start(d,defs){
  if(link||busy)return
  dismiss()
  lock(true)
  const session=new Link(d)
  link=session
  try{
    notice('Checking the firmware protocol…')
    const b=await session.read(defs,p=>notice('Reading saved layers · '+p+'%'))
    if(session!==link)return
    reset(b)
    const target=board.layers[0].find(k=>k>fnBase(board)&&k<fnBase(board)+board.layers.length)
    notice(target?'Your bindings are loaded. Choose Layer '+(target-fnBase(board))+' · Fn to edit Fn combinations, then click a key.':'Keymap read successfully. Compare the positions with your keyboard before editing.')
  }catch(e){
    if(session===link){
      await disconnect('No edits made. '+e.message)
      identify(d,e.message)
    }
  }finally{lock(false)}
}
function confirmModel(d,defs){
  const root=dialog('Check the keyboard model')
  const name=[...new Set(Object.values(defs).map(a=>a[0]))].join(' / ')
  node('pre',d.productName+' · '+usbId(d)+'\nLayout match · '+name,root)
  node('p','Continue only if this looks like your keyboard. The editor will request the protocol version and saved keymap. Reading makes no changes.',root)
  button('Read layers',()=>start(d,defs),root,'primary')
  button('Identify device',()=>identify(d),root)
  button('Cancel',dismiss,root)
}
async function choose(connect){
  if(!navigator.hid)return identify()
  try{
    const devices=await navigator.hid.requestDevice({filters:connect?[{usagePage:0xff60,usage:0x61}]:[]})
    if(!devices.length){
      if(connect)identify()
      return
    }
    const d=devices.find(compatible)||devices[0]
    if(!connect){
      identify(d)
      if(compatible(d)&&!link){
        const matched=(await catalog())[usbId(d)]
        if(matched&&$('diagnostic')&&Object.values(matched).every(validLayout)){
          button('Connect '+(matched.v3||matched.src)[0],()=>confirmModel(d,matched),$('diagnostic'),'primary')
        }
      }
      return
    }
    if(!compatible(d))return identify(d,'Unsupported report format. No commands sent.')
    const defs=(await catalog())[usbId(d)]
    if(defs&&Object.values(defs).every(validLayout))return confirmModel(d,defs)
    identify(d,'No matching layout in the offline catalog. No commands sent.')
    const root=$('diagnostic')
    node('p','If you have the manufacturer’s VIA keyboard definition JSON for this exact model, import it for a matrix view.',root)
    button('Import definition',()=>loadJSON(def=>{
      if(Number(def.vendorId)!==d.vendorId||Number(def.productId)!==d.productId)throw Error('The vendor or product ID differs.')
      const layout=[def.name,def.matrix?.rows,def.matrix?.cols,[],[]]
      if(!validLayout(layout))throw Error('Missing or invalid matrix information.')
      confirmModel(d,{src:layout,v3:layout})
    }),root)
  }catch(e){
    identify()
    node('p','USB selection unavailable. '+e.message,$('diagnostic'))
  }
}
$('connect').onclick=()=>link?disconnect():choose(true)
navigator.hid?.addEventListener('disconnect',e=>{
  if(e.device===link?.d)disconnect(busy?'USB disconnected during an operation. Reconnect to verify the current map.':'Keyboard disconnected. Reconnect to read it again.')
})
render()
