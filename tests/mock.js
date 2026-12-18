// An in-memory keyboard. No host device access.
function installMock(){
  class FakeDevice extends EventTarget {
    vendorId=0x3434
    productId=0x0100
    productName='Q1 Test'
    opened=false
    cols=15
    rows=6
    version=13
    writes=0
    messages=0
    store=Array.from({length:360},(_,i)=>i<90?i+4:1)
    collections=[{usagePage:0xff60,usage:0x61,...Object.fromEntries(['inputReports','outputReports'].map(x=>[x,[{reportId:0,items:[{reportCount:32,reportSize:8}]}]]))}]
    async open(){this.opened=true}
    async close(){this.opened=false}
    async sendReport(id,request){
      if(!this.opened||id||request.length!==32)throw Error('unexpected frame')
      this.messages++
      const data=request.slice(), index=data[1]*this.cols*this.rows+data[2]*this.cols+data[3]
      switch(request[0]){
        case 1:data[2]=this.version;break
        case 17:data[1]=4;break
        case 18:
          for(let j=0;j<data[3];j+=2){
            const k=this.store[(data[1]*256+data[2]+j)/2]
            data[j+4]=k>>8;data[j+5]=k&255
          }
          if(this.inconsistent)data[5]=57
          break
        case 4:data[4]=this.store[index]>>8;data[5]=this.store[index]&255;break
        case 5:
          if(!this.ignore)this.store[index]=data[4]*256+data[5]
          this.writes++
          break
        default:throw Error('forbidden command')
      }
      const e=new Event('inputreport')
      e.reportId=0;e.data=new DataView(data.buffer)
      setTimeout(()=>this.dispatchEvent(e),0)
    }
  }
  window.fake=new FakeDevice()
  window.fake.store[85]=0x5221
  navigator.hid.requestDevice=async()=>[window.fake]
}
module.exports={installMock}
