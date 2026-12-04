'use strict';
// Integration harness: npm test handles dependency-free tests; this script needs Playwright and Chromium.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const evidence=process.env.EVIDENCE_DIR||path.join(__dirname,'../../evidence');fs.mkdirSync(evidence,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:800,height:600}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.mock={queues:[],preferred:null,jobs:[],result:'submitted',pdf:0,settings:0};
  window.lunarxDesktop={listPrinters:async()=>({status:mock.listError?'unavailable':'available',printers:mock.queues,preferred:mock.preferred}),getPreferredPrinter:async()=>({preferred:mock.preferred}),setPreferredPrinter:async name=>{mock.preferred=mock.queues.find(p=>p.name===name);return{status:'saved'};},clearPreferredPrinter:async()=>{mock.preferred=null;return{status:'cleared'};},printReceipt:async args=>{mock.jobs.push(args);if(mock.result==='submitted'&&args.remember)mock.preferred=mock.queues.find(p=>p.name===args.name);return{status:mock.result,reason:mock.result==='timed_out'?'Confira a fila antes de clicar em Imprimir novamente.':'Windows recusou o envio.'};},saveReceiptPdf:async()=>{mock.pdf++;return{status:'saved'};},saveReportPdf:async()=>{mock.report=true;return{status:'saved'};},openWindowsPrinters:async()=>{mock.settings++;return{status:'opened'};}};
 });
 const http=require('node:http');const root=path.resolve(__dirname,'../web');const server=http.createServer((req,res)=>{const p=path.join(root,decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');try{res.end(fs.readFileSync(p));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
 await page.waitForFunction(()=>!!window.LX?.printing);await page.waitForTimeout(5500);
 const start=()=>page.evaluate(()=>{window.before=JSON.stringify(LX.store.state);LX.printing.printHtml('<article class="print-document"><h1>COMPROVANTE DE ENTRADA</h1><p>PLACA TESTE · São Paulo · R$ 25,50</p></article>');});
 const finish=async()=>{await page.waitForFunction(()=>!LX.printing.busy);assert.equal(await page.locator('#printArea').innerHTML(),'');assert.equal(await page.evaluate(()=>JSON.stringify(LX.store.state)===before),true);};
 const set=state=>page.evaluate(s=>Object.assign(mock,s),state);
 const a={name:'EPSON_SYSTEM_80',displayName:'Epson 80 mm',isDefault:false},b={name:'OFFICE_SYSTEM',displayName:'Office',isDefault:false};
 // A: no queues; refresh/settings/PDF/cancel remain available.
 await start();await page.locator('#printerDialog').waitFor({state:'visible'});
 assert.match(await page.locator('#printerMessage').innerText(),/Nenhuma impressora instalada/);assert.equal(await page.locator('#printerSubmit').isDisabled(),true);
 await page.locator('#printerWindows').click();assert.equal(await page.evaluate(()=>mock.settings),1);
 await page.screenshot({path:path.join(evidence,'no-printers-800x600.png')});
 // I,B: install/connect while picker stays open, refresh retains document.
 await set({queues:[a]});await page.locator('#printerRefresh').click();assert.equal(await page.locator('#printerSelect').inputValue(),a.name);assert.match(await page.locator('#printArea').innerHTML(),/São Paulo/);
 await page.locator('#printerSubmit').click();await finish();assert.equal(await page.evaluate(()=>mock.jobs[0].name),a.name);
 // E: saved printer sends directly; F: unchecked choice prompts again.
 await start();await finish();assert.equal(await page.evaluate(()=>mock.jobs.length),2);
 await set({preferred:null});await start();await page.locator('#printerDialog').waitFor({state:'visible'});await page.locator('#printerRemember').uncheck();await page.locator('#printerSubmit').click();await finish();assert.equal(await page.evaluate(()=>mock.preferred),null);
 await start();await page.locator('#printerDialog').waitFor({state:'visible'});await page.locator('#printerCancel').click();await finish();
 // C: no default -> blank with several printers. D: default preselected, alternate wins.
 await set({queues:[a,b]});await start();await page.locator('#printerDialog').waitFor({state:'visible'});assert.equal(await page.locator('#printerSelect').inputValue(),'');assert.equal(await page.locator('#printerSubmit').isDisabled(),true);
 await page.locator('#printerSelect').selectOption(b.name);await page.locator('#printerSubmit').click();await finish();assert.equal(await page.evaluate(()=>mock.jobs.at(-1).name),b.name);
 await set({queues:[a,{...b,isDefault:true}],preferred:null});await start();await page.locator('#printerDialog').waitFor({state:'visible'});assert.equal(await page.locator('#printerSelect').inputValue(),b.name);await page.locator('#printerSelect').selectOption(a.name);
 await page.screenshot({path:path.join(evidence,'printer-picker-800x600.png')});await page.locator('#printerSubmit').click();await finish();
 // G: preferred disappeared; cancel preserves preference/data. Escape works.
 await set({queues:[b]});await start();await page.locator('#printerDialog').waitFor({state:'visible'});assert.match(await page.locator('#printerMessage').innerText(),/preferida não está disponível/);await page.keyboard.press('Escape');await finish();assert.equal(await page.evaluate(()=>mock.preferred.name),a.name);
 // J/K/L: failure and ambiguous timeout never resubmit themselves; second click cannot start a concurrent document.
 for(const status of ['failed','timed_out']){
  await set({queues:[a,b],preferred:a,result:status});const count=await page.evaluate(()=>mock.jobs.length);
  await start();await page.locator('#printerDialog').waitFor({state:'visible'});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>mock.jobs.length),count+1);
  await page.evaluate(()=>LX.printing.printHtml('DUPLICATE'));assert.equal(await page.evaluate(()=>mock.jobs.length),count+1);assert.doesNotMatch(await page.locator('#printArea').innerHTML(),/DUPLICATE/);
  if(status==='timed_out')assert.match(await page.locator('#printerMessage').innerText(),/Confira a fila/);
  await page.locator('#printerCancel').click();await finish();
 }
 // N: intentional PDF fallback, no extra submission.
 await set({preferred:null,result:'submitted',queues:[]});await start();await page.locator('#printerDialog').waitFor({state:'visible'});await page.locator('#printerPdf').click();await finish();assert.equal(await page.evaluate(()=>mock.pdf),1);
 // Enumeration failure is distinct from an empty list.
 await set({listError:true});await start();await page.locator('#printerDialog').waitFor({state:'visible'});assert.match(await page.locator('#printerMessage').innerText(),/Não foi possível consultar/);assert.doesNotMatch(await page.locator('#printerMessage').innerText(),/Nenhuma impressora instalada/);await page.locator('#printerCancel').click();await finish();
 // H: settings changes and clears preference without a financial mutation.
 await set({listError:false,queues:[a,b]});await page.evaluate(()=>{LX.printing.configurePrinter();});await page.locator('#printerDialog').waitFor({state:'visible'});await page.locator('#printerSelect').selectOption(b.name);await page.locator('#printerSubmit').click();await page.waitForFunction(()=>!LX.printing.busy);assert.equal(await page.evaluate(()=>mock.preferred.name),b.name);await page.evaluate(()=>LX.printing.forgetPrinter());assert.equal(await page.evaluate(()=>mock.preferred),null);
 // O: reports go to report PDF only.
 await page.evaluate(()=>{before=JSON.stringify(LX.store.state);LX.printing.report('Relatório',[{label:'Recebido',value:'R$ 50,00'}]);});await finish();assert.equal(await page.evaluate(()=>mock.report),true);
 assert.deepEqual(errors,[]);
 // Q: unbundled browser uses its native print dialog without desktop API.
 await page.evaluate(()=>{delete window.lunarxDesktop;window.print=()=>{window.browserPrinted=true;window.dispatchEvent(new Event('afterprint'));};before=JSON.stringify(LX.store.state);LX.printing.printHtml('Browser receipt');});await page.waitForTimeout(80);await finish();assert.equal(await page.evaluate(()=>browserPrinted),true);
 await browser.close();server.close();console.log('PASS UI A–O and browser fallback Q: real Chromium DOM, mocked desktop IPC; no Windows/hardware claim.');
})().catch(e=>{console.error(e);process.exit(1);});
