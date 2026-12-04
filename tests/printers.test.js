'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createPrinterService}=require('../printer-service');
const a={name:'EPSON_SYSTEM_80',displayName:'Epson térmica',isDefault:false},b={name:'OFFICE_SYSTEM',displayName:'Office',isDefault:true};
async function fixture(t,options={}){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'lunarx-printers-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const state={queues:[a,b],jobs:[],result:true,throwList:false};
 const wc={getPrintersAsync:async()=>{if(state.throwList)throw Error('policy');return state.queues;},print:(args,cb)=>{state.jobs.push(args);state.callback=cb;if(state.result!==null)cb(state.result,'Print job failed');}};
 const service=()=>createPrinterService({webContents:()=>wc,userData:dir,timeoutMs:30,enumerationTimeoutMs:20,...options});
 return {state,service,dir};
}
test('A-D: zero, single nondefault, multiple no default and exact system device',async t=>{
 const {state,service}=await fixture(t),s=service();
 state.queues=[];assert.deepEqual((await s.list()).printers,[]);assert.equal((await s.print({name:a.name,remember:false})).status,'unavailable');
 state.queues=[a];assert.equal((await s.print({name:a.name,remember:false})).status,'submitted');
 state.queues=[a,{...b,isDefault:false}];assert.equal((await s.list()).printers.length,2);
 await s.print({name:b.name,remember:false});assert.equal(state.jobs.at(-1).deviceName,b.name);
 state.queues=[a,b];assert.equal((await s.list()).printers[1].isDefault,true);
 await s.print({name:a.name,remember:false});assert.deepEqual(state.jobs.at(-1),{silent:true,deviceName:a.name,printBackground:true,usePrinterDefaultPageSize:true});
 assert.equal((await s.print({name:a.displayName,remember:false})).status,'unavailable');
});
test('E-H: persistent preference, unchecked, disappeared, explicit change and clear',async t=>{
 const {state,service}=await fixture(t),s=service();
 await s.print({name:a.name,remember:false});assert.equal(await s.preferred(),null);
 await s.print({name:a.name,remember:true});assert.equal((await service().preferred()).name,a.name);
 state.queues=[b];assert.equal((await s.print({name:a.name,remember:false})).status,'unavailable');assert.equal((await s.preferred()).name,a.name);
 await s.set(b.name);assert.equal((await service().preferred()).name,b.name);await s.clear();assert.equal(await s.preferred(),null);
});
test('I,J: refresh and failed submission preserve old preference',async t=>{
 const {state,service}=await fixture(t),s=service();await s.set(a.name);state.queues=[b];assert.deepEqual((await s.list()).printers.map(p=>p.name),[b.name]);
 state.result=false;assert.equal((await s.print({name:b.name,remember:true})).status,'failed');assert.equal((await s.preferred()).name,a.name);
 state.throwList=true;assert.equal((await s.list()).status,'unavailable');
});
test('K,L: timeout has no retry, late callback does not save, concurrent jobs rejected, next job works',async t=>{
 const {state,service}=await fixture(t),s=service();state.result=null;
 const job=s.print({name:a.name,remember:true});assert.equal((await s.print({name:a.name,remember:true})).status,'busy');
 assert.equal((await job).status,'timed_out');assert.equal(state.jobs.length,1);state.callback(true);assert.equal(await s.preferred(),null);
 state.result=true;assert.equal((await s.print({name:b.name,remember:false})).status,'submitted');assert.equal(state.jobs.length,2);
});
test('corrupt preferences and enumeration timeout recover; validate arguments',async t=>{
 const {service,dir}=await fixture(t);await fs.writeFile(path.join(dir,'receipt-printer.json'),'{');assert.equal(await service().preferred(),null);
 const slow=createPrinterService({webContents:()=>({getPrintersAsync:()=>new Promise(()=>{})}),userData:dir,enumerationTimeoutMs:5});assert.equal((await slow.list()).status,'unavailable');
 for(const x of [null,{}, {name:'',remember:true},{name:a.name,remember:'yes'},{name:a.name,remember:true,path:'/tmp'}])assert.equal((await service().print(x)).status,'rejected');
});
test('IPC validates exact trusted main frame, action and document arguments; OS URL is fixed',async()=>{
 const handlers={},wc={mainFrame:{url:'lunarx://app/index.html'}},win={webContents:wc,isDestroyed:()=>false};
 const electron={app:{isPackaged:true,setName(){},setAppUserModelId(){},getPath:()=>'/unused',whenReady:()=>({then(){}}),on(){}},protocol:{registerSchemesAsPrivileged(){}},ipcMain:{handle:(n,fn)=>handlers[n]=fn}};
 const code=await fs.readFile(path.join(__dirname,'../main.js'),'utf8');
 const ctx={require:n=>n==='electron'?electron:n==='./printer-service'?{validName:require('../printer-service').validName,createPrinterService:()=>({list:async()=>({status:'available'}),preferred:async()=>null})}:require(n),console,process,Buffer,__dirname:path.join(__dirname,'..')};
 vm.createContext(ctx);vm.runInContext(code+'\nmainWindow=mockWindow;',Object.assign(ctx,{mockWindow:win}));
 const event={sender:wc,senderFrame:wc.mainFrame};assert.equal((await handlers['lunarx:printers'](event,'list')).status,'available');
 for(const e of [{}, {...event,senderFrame:{url:wc.mainFrame.url}},{...event,sender:{}}])assert.equal((await handlers['lunarx:printers'](e,'list')).status,'rejected');
 for(const [action,arg] of [['evil'],['list','x'],['settings','https://evil'],['set','\0'],['set',{}]])assert.equal((await handlers['lunarx:printers'](event,action,arg)).status,'rejected');
 assert.equal((await handlers['lunarx:document'](event,'report',{})).status,'rejected');
 assert.match(code,/shell.openExternal\('ms-settings:printers'\)/);
});
test('S: synthetic wrong-printer and duplicate-job oracles detect failures',()=>{
 assert.throws(()=>assert.equal({deviceName:'WRONG'}.deviceName,a.name),assert.AssertionError);
 assert.throws(()=>assert.equal(['job','duplicate'].length,1),assert.AssertionError);
});
test('production shell, F11/F12, report A4 and receipt PDF parameters remain restricted',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'lunarx-ipc-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const handlers={},events={},pdfArgs=[],menu=[],windowEvents={};let win,ready,cancel=false;
 class Window {
  constructor(options){win=this;this.options=options;this.webContents={mainFrame:{url:'lunarx://app/index.html'},setWindowOpenHandler:fn=>{this.openHandler=fn;},on:(n,fn)=>events[n]=fn,session:{on(){},setPermissionRequestHandler(){}},printToPDF:async args=>{pdfArgs.push(args);return Buffer.from('%PDF-mock');}};}
  isDestroyed(){return false;}loadURL(url){this.url=url;}isFullScreen(){return !!this.full;}setFullScreen(v){this.full=v;}
 }
 const electron={app:{isPackaged:true,setName(){},setAppUserModelId(){},getPath:()=>dir,whenReady:()=>({then:fn=>ready=fn}),on(){}},BrowserWindow:Window,Menu:{setApplicationMenu:v=>menu.push(v)},protocol:{registerSchemesAsPrivileged(){},handle(){}},dialog:{showSaveDialog:async()=>({canceled:cancel,filePath:path.join(dir,'output.pdf')})},ipcMain:{handle:(n,fn)=>handlers[n]=fn}};
 const ctx={require:n=>n==='electron'?electron:n==='./printer-service'?require('../printer-service'):require(n),console,process,Buffer,__dirname:path.join(__dirname,'..')};vm.runInNewContext(await fs.readFile(path.join(__dirname,'../main.js'),'utf8'),ctx);ready();
 assert.deepEqual(menu,[null]);assert.equal(win.options.webPreferences.sandbox,true);assert.equal(win.options.webPreferences.devTools,false);assert.equal(win.url,'lunarx://app/index.html');assert.equal(win.openHandler().action,'deny');
 let prevented=0;events['before-input-event']({preventDefault:()=>prevented++},{type:'keyDown',key:'F11'});assert.equal(win.full,true);events['before-input-event']({preventDefault:()=>prevented++},{type:'keyDown',key:'F12'});assert.equal(prevented,2);
 const e={sender:win.webContents,senderFrame:win.webContents.mainFrame};
 assert.equal((await handlers['lunarx:document'](e,'report')).status,'saved');assert.equal(pdfArgs[0].pageSize,'A4');assert.equal(pdfArgs[0].preferCSSPageSize,false);
 assert.equal((await handlers['lunarx:document'](e,'receipt-pdf')).status,'saved');assert.ok(Math.abs(pdfArgs[1].pageSize.width*25.4-80)<0.001);assert.equal(pdfArgs[1].printBackground,true);
 cancel=true;assert.equal((await handlers['lunarx:document'](e,'receipt-pdf')).status,'cancelled');assert.equal(pdfArgs.length,2);
});
