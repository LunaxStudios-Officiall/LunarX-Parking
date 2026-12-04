const {_electron:electron}=require('playwright');const fs=require('fs'),assert=require('assert/strict'),path=require('path');
const evidence=process.env.EVIDENCE_DIR||path.resolve(__dirname,'../../evidence');fs.mkdirSync(evidence,{recursive:true});
const executablePath=process.env.ELECTRON_PATH||require('electron');
const profile=process.env.SYNTHETIC_PROFILE||path.resolve(__dirname,'../../synthetic-profile');
const args=[...(process.platform==='linux'?['--no-sandbox','--headless','--ozone-platform=headless']:[]),'--user-data-dir='+profile,path.resolve(__dirname,'..')];
(async()=>{
 const app=await electron.launch({executablePath,args,env:{...process.env,ELECTRON_DISABLE_SECURITY_WARNINGS:'true'},timeout:20000});
 const page=await app.firstWindow();await page.waitForFunction(()=>!!window.LX?.printing);await page.waitForTimeout(5500);
 console.log('Electron',await app.evaluate(({app})=>({version:process.versions.electron,userData:app.getPath('userData'),name:app.name})));
 await page.evaluate(()=>{document.querySelector('#printArea').innerHTML=LX.printing.wrap('COMPROVANTE DE TESTE',LX.printing.row('PLACA','TESTE00')+LX.printing.row('TOTAL','R$ 25,50')+LX.printing.row('CIDADE','São Paulo'));});
 const receipt=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.printToPDF({pageSize:{width:3.149606,height:11.692913},margins:{top:0.08,bottom:0.08,left:0,right:0},printBackground:true,preferCSSPageSize:false})).toString('base64'));fs.writeFileSync(path.join(evidence,'receipt-electron.pdf'),Buffer.from(receipt,'base64'));
 await page.evaluate(()=>{document.body.classList.add('lx-pdf-report');document.querySelector('#printArea').innerHTML=LX.printing.wrap('RELATÓRIO DE CAIXA',LX.printing.row('Recebido','R$ 50,00')+LX.printing.row('Pendências','R$ 15,00'));});
 const report=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.printToPDF({pageSize:'A4',printBackground:true,preferCSSPageSize:false})).toString('base64'));fs.writeFileSync(path.join(evidence,'report-electron.pdf'),Buffer.from(report,'base64'));
 // A disposable synthetic profile: prove same-origin storage survives a normal restart on Linux.
 await page.evaluate(()=>localStorage.setItem('lunarx_printer_patch_synthetic',JSON.stringify({vehicle:'TESTE00',openDebt:15,cashMovement:50})));
 await app.close();
 const again=await electron.launch({executablePath,args,timeout:20000});
 const p=await again.firstWindow();await p.waitForFunction(()=>!!window.LX?.printing);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('lunarx_printer_patch_synthetic'))),{vehicle:'TESTE00',openDebt:15,cashMovement:50});await again.close();console.log('PASS actual Electron 45.2.3 Linux PDF generation and synthetic origin-storage restart. Windows installer/physical print NOT_TESTED.');
})().catch(e=>{console.error(e);process.exit(1);});
