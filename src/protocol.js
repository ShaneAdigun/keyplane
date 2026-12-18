// Keyplane • GPL-3.0. This transport only handles the VIA raw HID interface.
const hex=(v,n=4)=>v.toString(16).toUpperCase().padStart(n,'0')
const usbId=d=>hex(d.vendorId)+':'+hex(d.productId)
const validLayout=a=>a && typeof a[0]==='string' && [a[1],a[2]].every(n=>Number.isInteger(n)&&n>=1&&n<=64) && a[1]*a[2]<=512
const rawReport=r=>r.reportId===0 && r.items.reduce((n,i)=>n+i.reportSize*i.reportCount,0)===256
function compatible(d){
  return d.collections.some(c=>c.usagePage===0xff60 && c.usage===0x61 &&
    c.inputReports.some(rawReport) && c.outputReports.some(rawReport))
}
function describe(d) {
  return [d.productName||'USB device', 'VID_'+hex(d.vendorId)+'  PID_'+hex(d.productId),
    'HID collections '+d.collections.map(c=>hex(c.usagePage)+'/'+hex(c.usage)).join(', '),
    compatible(d)?'VIA-style interface found':'No standard VIA interface on this selection'].join('\n')
}
let database
async function catalog(){
  if(!database){
    const packed=Uint8Array.from(atob(document.getElementById('catalog').textContent),c=>c.charCodeAt(0))
    database=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  }
  return database
}
class Link {
  constructor(device){this.d=device}
  async close(){
    this.closed=true
    this.cancel?.()
    if(this.d.opened)await this.d.close().catch(()=>{})
  }
  async packet(request,echo=request.length){
    if(this.closed||this.pending||!this.d.opened)throw Error('USB connection unavailable. Reconnect the keyboard.')
    this.pending=true
    const d=this.d, buf=new Uint8Array(32)
    buf.set(request)
    try{
      return await new Promise((resolve,reject)=>{
        const done=(bytes,err)=>{
          clearTimeout(timer)
          d.removeEventListener('inputreport',receive)
          this.cancel=null
          if(err)reject(Error(err))
          else resolve(bytes)
        }
        const receive=e=>{
          if(e.reportId!==0||e.data.byteLength!==32)return
          const a=new Uint8Array(e.data.buffer,e.data.byteOffset,32).slice()
          if(a[0]===255)return done(null,'Firmware declined this command.')
          if(request.slice(0,echo).every((x,i)=>a[i]===x))done(a)
        }
        const timer=setTimeout(()=>done(null,'No matching USB reply. Close other keyboard utilities and reconnect.'),1800)
        this.cancel=()=>done(null,'Keyboard disconnected.')
        d.addEventListener('inputreport',receive)
        d.sendReport(0,buf).catch(err=>done(null,err.message))
      })
    }finally{this.pending=false}
  }
  async info(){
    const p=await this.packet([1])
    const version=p[1]*256+p[2]
    if(version<9||version>13)throw Error('Unsupported firmware protocol '+version+'.')
    const count=(await this.packet([17]))[1]
    if(!count||count>32)throw Error('Unrecognized layer count.')
    return {version,count}
  }
  async key(l,i){
    const a=await this.packet([4,l,Math.floor(i/this.cols),i%this.cols])
    return a[4]*256+a[5]
  }
  async read(definitions,progress){
    if(!compatible(this.d))throw Error('Incompatible USB interface.')
    await this.d.open()
    const {version,count}=await this.info()
    const layout=definitions[version>=11?'v3':'src']||definitions.v3||definitions.src
    if(!validLayout(layout))throw Error('Invalid matrix dimensions.')
    const [name,rows,cols,geometry,custom]=layout
    Object.assign(this,{cols,rows,version,count})
    const size=rows*cols,total=size*count
    const flat=[]
    for(let offset=0;offset<2*total;offset+=28){
      const len=Math.min(28,2*total-offset)
      const a=await this.packet([18,offset>>8,offset&255,len])
      for(let j=4;j<4+len;j+=2)flat.push(a[j]*256+a[j+1])
      progress(Math.round(85*flat.length/total))
    }
    if(!flat.some(k=>k>=4&&k<=231))throw Error('No recognizable basic keys in the returned map.')
    const layers=Array.from({length:count},(_,l)=>flat.slice(l*size,(l+1)*size))
    for(let l=0;l<count;l++){
      const checks=new Set([0,size-1,Math.max(0,layers[l].findIndex(k=>k>1))])
      // Cross-check the bulk map against all base positions on both Melody96 RGB revisions.
      if(l===0&&name==='Melody96 RGB'){
        for(const [index] of geometry)checks.add(index)
      }
      progress(85+Math.floor(15*l/count))
      for(const i of checks){
        if(await this.key(l,i)!==layers[l][i])throw Error('Layout and individual key reads disagree. Editing is disabled.')
      }
    }
    return {id:usbId(this.d),name,rows,cols,geometry,custom,version,layers}
  }
  async write(l,i,old,value){
    if(!Number.isInteger(i)||i<0||i>=this.rows*this.cols||!Number.isInteger(l)||l<0||l>=this.count||
       !Number.isInteger(value)||value<0||value>65535) throw Error('Out of range.')
    const {version,count}=await this.info()
    if(version!==this.version||count!==this.count||await this.key(l,i)!==old)
      throw Error('The board changed since it was read. Write canceled.')
    await this.packet([5,l,Math.floor(i/this.cols),i%this.cols,value>>8,value&255])
    if(await this.key(l,i)!==value)throw Error('The keyboard did not return the requested binding.')
  }
}
