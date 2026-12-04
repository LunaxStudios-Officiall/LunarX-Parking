'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
function renderer(){
 let html='', actions=[], toast=[],pdf='saved',receipt='submitted';
 const area={get innerHTML(){return html},set innerHTML(x){html=x},querySelectorAll(){return []}};
 const U={$:()=>area,escapeHtml:s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),cleanText:String,formatPlate:String,dateTime:String,date:String,toUpper:s=>String(s||'').toUpperCase(),number:n=>Number(n)||0,money:n=>'R$ '+Number(n||0).toFixed(2)};
 const LX={utils:U,RESERVED_PENDING:'PENDENTE',store:{state:{config:{nomeEstacionamento:'Teste <script>alert(1)</script>'},clubPlans:[]}},ui:{toast:(...a)=>toast.push(a),confirm:async()=>true}};
 const document={fonts:{ready:Promise.resolve()},body:{classList:{add(){},remove(){}}}};
 const window={LX,lunarxDesktop:{listPrinters:async()=>({status:'available',printers:[{name:'queue',displayName:'Queue'}],preferred:{name:'queue'}}),saveReceiptPdf:async()=>{actions.push('pdf');return{status:pdf}},printReceipt:async()=>{actions.push('receipt');return{status:receipt}},saveReportPdf:async()=>{actions.push('pdf');return{status:pdf}}},removeEventListener(){},addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'web/assets/js/services/printing.js'),'utf8'),{window,document,requestAnimationFrame:f=>f(),setTimeout,Promise,Array,Number,String,Math,parseInt,console});
 LX.printing.choosePrinter=async()=>({status:'pdf'});
 return {LX,actions,toast,area,setReceipt:s=>receipt=s};
}
const settle=()=>new Promise(r=>setTimeout(r,10));
test('entrada escapa texto e envia apenas um comprovante',async()=>{const x=renderer();x.LX.printing.entry({vaga:'1',placa:'ABC1234',modelo:'<img src=x onerror=alert(1)>',cor:'Azul',modoEntrada:'HORA',entrada:'hoje'});assert.match(x.area.innerHTML,/&lt;img/);assert.doesNotMatch(x.area.innerHTML,/<script>/);await settle();assert.deepEqual(x.actions,['receipt']);assert.equal(x.area.innerHTML,'');});
test('relatório e fechamento vão para PDF; não para impressora térmica',async()=>{const x=renderer();x.LX.printing.report('Receita',[{label:'Recebido',value:'R$ 50,00'}]);assert.match(x.area.innerHTML,/R\$ 50,00/);await settle();assert.deepEqual(x.actions,['pdf']);x.LX.printing.closure({totaisPorMetodo:{Pix:50},totalRecebido:50,pendingReceivables:15,pendingCount:1});assert.match(x.area.innerHTML,/50\.00/);assert.match(x.area.innerHTML,/15\.00/);await settle();assert.deepEqual(x.actions,['pdf','pdf']);});
test('falha de impressora oferece PDF sem repetir impressão',async()=>{const x=renderer();x.setReceipt('no-printer');x.LX.printing.entry({vaga:'1',placa:'ABC',modelo:'A',cor:'B',modoEntrada:'HORA',entrada:'hoje'});await settle();assert.deepEqual(x.actions,['receipt','pdf']);});
test('comprovante do clube não inclui CPF',async()=>{const x=renderer();x.LX.printing.club({nome:'Pessoa',cpf:'12345678901',paymentHistory:[]},{valor:12,data:'hoje'}, {nome:'Plano',frequencia:'MONTHLY'});assert.doesNotMatch(x.area.innerHTML,/12345678901|CPF/);await settle();});
test('configuração do wrapper restringe IPC e mantém identidade',()=>{const main=fs.readFileSync(path.join(root,'main.js'),'utf8'),pre=fs.readFileSync(path.join(root,'preload.js'),'utf8'),pkg=require(path.join(root,'package.json'));assert.equal(pkg.version,'1.0.0');assert.equal(pkg.build.appId,'com.lunarxparking.lx');assert.match(main,/Menu\.setApplicationMenu\(null\)/);assert.match(main,/devTools:isDevelopment/);assert.match(main,/nodeIntegration:false,contextIsolation:true,sandbox:true/);assert.match(main,/input\.key\.toUpperCase/);assert.match(pre,/printReceipt/);assert.doesNotMatch(pre,/exposeInMainWorld\([^\n]*ipcRenderer/);});

test('manifesto corresponde exatamente aos arquivos web',()=>{const crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync(path.join(root,'web/release-manifest.json'),'utf8'));assert.equal(manifest.hashed_file_count,manifest.files.length);for(const item of manifest.files){const bytes=fs.readFileSync(path.join(root,'web',item.path));assert.equal(bytes.length,item.size,item.path+' tamanho');assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),item.sha256,item.path+' SHA-256');}});
