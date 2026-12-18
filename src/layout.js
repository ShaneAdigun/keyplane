const labels=new Map(), codes=new Map()
function add(start,names,events=''){
  events=events.split(' ')
  names.split(' ').forEach((name,j)=>{
    labels.set(start+j,name.replaceAll('_',' '))
    if(events[j])codes.set(events[j],start+j)
  })
}
const range=(n,start=0)=>Array.from({length:n},(_,i)=>i+start)
const series=(prefix,n,start=1)=>range(n,start).map(i=>prefix+i).join(' ')
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
add(0,'Off Through')
add(4,letters.join(' '),letters.map(c=>'Key'+c).join(' '))
add(30,'1 2 3 4 5 6 7 8 9 0',series('Digit',9)+' Digit0')
add(40,"Enter Esc Bksp Tab Space - = [ ] \\ # ; ' ` , . / Caps",'Enter Escape Backspace Tab Space Minus Equal BracketLeft BracketRight Backslash IntlHash Semicolon Quote Backquote Comma Period Slash CapsLock')
add(58,series('F',12),series('F',12))
add(70,'PrtSc ScrLk Pause Ins Home PgUp Del End PgDn → ← ↓ ↑ Num / * − + Enter','PrintScreen ScrollLock Pause Insert Home PageUp Delete End PageDown ArrowRight ArrowLeft ArrowDown ArrowUp NumLock NumpadDivide NumpadMultiply NumpadSubtract NumpadAdd NumpadEnter')
add(89,'1 2 3 4 5 6 7 8 9 0 . ISO Menu',series('Numpad',9)+' Numpad0 NumpadDecimal IntlBackslash ContextMenu')
add(104,series('F',12,13),series('F',12,13))
add(168,'Mute Vol+ Vol− Next Prev Stop Play Media Eject','AudioVolumeMute AudioVolumeUp AudioVolumeDown MediaTrackNext MediaTrackPrevious MediaStop MediaPlayPause LaunchMediaPlayer Eject')
add(177,'Mail Calc PC Search Web Back Fwd Stop Reload Fav')
add(187,'Fast Rewind Sun+ Sun−')
add(224,'Ctrl Shift Alt Win Ctrl Shift Alt Win','ControlLeft ShiftLeft AltLeft MetaLeft ControlRight ShiftRight AltRight MetaRight')
const longNames={0:'Disabled',1:'Transparent · use lower layer',42:'Backspace',57:'Caps Lock',70:'Print Screen',71:'Scroll Lock',73:'Insert',75:'Page Up',76:'Delete',78:'Page Down',79:'Right arrow',80:'Left arrow',81:'Down arrow',82:'Up arrow',168:'Mute audio',169:'Volume up',170:'Volume down',171:'Next track',172:'Previous track',174:'Play / pause',178:'Calculator',189:'Brightness up',190:'Brightness down'}
function fnBase(b){return b.version>=11?0x5220:0x5100}
function legend(k,b,full=false){
  if(labels.has(k)){
    const name=labels.get(k)
    if(!full)return name
    if(k>=224)return (k<228?'Left ':'Right ')+name
    return longNames[k]||(k>=83&&k<=99?'Numpad ':'')+name
  }
  if(!b)return '0x'+hex(k)
  const v=b.version>=11
  const types=v?[0x5200,0x5220,0x5240,0x5260,0x5280,0x52c0]:[0x5000,0x5100,0x5200,0x5300,0x5400,0x5800]
  for(let t=0;t<types.length;t++){
    const layer=k-types[t]
    if(layer>=0&&layer<32)return (full?['Move to layer ','Hold for layer ','Default layer ','Toggle layer ','One-shot layer ','Tap toggle layer ']:['To ','Fn ','Def ','Tg ','OS ','TT '])[t]+layer
  }
  if(k>=0x4000&&k<=0x4fff)return 'L'+((k>>8)&15)+'/'+legend(k&255,b)
  if(k>=256&&k<0x2000){
    return ['C','S','A','W'].filter((_,i)=>k&(256<<i)).join('')+'+'+legend(k&255,b)
  }
  if(v&&k>=0x7700&&k<0x7780)return 'Macro '+(k-0x7700)
  if(v&&k>=0x7e00&&b.custom[k-0x7e00])return b.custom[k-0x7e00]
  if(v&&k>=0x7800&&k<0x7807)return 'Light '+['on','off','±','−','+','step','pulse'][k-0x7800]
  if(v&&k>=0x7820&&k<=0x782a)return 'RGB '+['±','next','prev','H+','H−','S+','S−','V+','V−','T+','T−'][k-0x7820]
  if(v&&k>=0x7840&&k<=0x784e)return 'RGB '+['on','off','±','next','prev','H+','H−','S+','S−','V+','V−','T+','T−','F+','F−'][k-0x7840]
  return '0x'+hex(k)
}
function template(style){
  const compact=style==='60'||style==='65', arrows=style==='65'||style==='75', wide=style==='80'||style==='100'
  let y=compact?0:1.26, geometry=[]
  function row(x,y,items){
    for(const item of items){
      let [k,w=1,h=1]=Array.isArray(item)?item:[item]
      if(k!=null)geometry.push([k,x,y,w,h])
      x+=w
    }
  }
  const alpha=s=>s.split('').map(c=>letters.indexOf(c)+4)
  if(style==='96'){
    // Printed tester positions. The editor always uses the actual USB keymap.
    row(0,0,[41,...range(12,58),70,71,72,73,74,76])
    row(0,1,[53,...range(10,30),45,46,[42,2],83,84,85,86])
    row(0,2,[[43,1.5],...alpha('QWERTYUIOP'),47,48,[49,1.5],95,96,97,[87,1,2]])
    row(0,3,[[57,1.75],...alpha('ASDFGHJKL'),51,52,[40,2.25],92,93,94])
    row(0,4,[[225,2.25],...alpha('ZXCVBNM'),54,55,56,[229,1.75],82,89,90,91,[88,1,2]])
    row(0,5,[[224,1.25],[227,1.25],[226,1.25],[44,6.25],230,999,228,80,81,79,98,99])
    return geometry
  }
  if(!compact){
    let gap=wide?0.5:0.25
    row(0,0,[41,null,...range(4,58),[null,gap],...range(4,62),[null,gap],...range(4,66)])
    if(!wide)row(15,0,[76])
  }
  row(0,y,[compact?41:53,...range(10,30),45,46,[42,2]])
  row(0,y+1,[[43,1.5],...alpha('QWERTYUIOP'),47,48,[49,1.5]])
  row(0,y+2,[[57,1.75],...alpha('ASDFGHJKL'),51,52,[40,2.25]])
  row(0,y+3,[[225,2.25],...alpha('ZXCVBNM'),54,55,56,[229,arrows?1.75:2.75]])
  row(0,y+4,[[224,1.25],[227,1.25],[226,1.25],[44,6.25],...(arrows?[230,999,228,80,81,79]:[[230,1.25],[999,1.25],[101,1.25],[228,1.25]])])
  if(arrows){
    row(14,y+3,[82])
    ;[compact?76:74,75,78,77].forEach((k,i)=>row(15,y+i,[k]))
  }
  if(wide){
    row(15.36,0,[70,71,72])
    row(15.36,y,[73,74,75])
    row(15.36,y+1,[76,77,78])
    row(16.36,y+3,[82])
    row(15.36,y+4,[80,81,79])
  }
  if(style==='100'){
    ;[[83,84,85,86],[95,96,97,[87,1,2]],[92,93,94],[89,90,91,[88,1,2]],[[98,2],99]].forEach((a,i)=>row(18.72,y+i,a))
  }
  return geometry
}
function example(){
  const g=template('75'),rows=6,cols=16
  const base=Array(rows*cols).fill(0), fn=Array(rows*cols).fill(1)
  const geometry=g.map(([k,x,y,w,h])=>{
    const i=Math.round(y)*cols+Math.floor(x)
    base[i]=k===999?0x5221:k
    fn[i]=({58:190,59:189,60:178,61:177,64:172,65:174,66:171,67:168,68:170,69:169,82:0x7849,81:0x784a})[k]??1
    return [i,x,y,w,h]
  })
  return {sample:true,name:'Sample 75%',id:'Sample',version:13,rows,cols,geometry,custom:[],layers:[base,fn]}
}
