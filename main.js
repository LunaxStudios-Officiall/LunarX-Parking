'use strict';
const {app, BrowserWindow, Menu, protocol, net, dialog, ipcMain, shell} = require('electron');
const path = require('path');
const fs = require('fs/promises');
const {randomUUID} = require('crypto');
const {pathToFileURL} = require('url');
const isDevelopment = !app.isPackaged;
let mainWindow;
let printBusy = false;
const {createPrinterService,validName}=require('./printer-service');
protocol.registerSchemesAsPrivileged([{scheme:'lunarx', privileges:{standard:true, secure:true, supportFetchAPI:true, stream:true}}]);
app.setName('LunarX Parking');
app.setAppUserModelId('com.lunarxparking.lx');
const printers=createPrinterService({webContents:()=>mainWindow.webContents,userData:app.getPath('userData')});
function trusted(event) {
  return !!mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents &&
    event.senderFrame === mainWindow.webContents.mainFrame && event.senderFrame.url === 'lunarx://app/index.html';
}
async function savePdf(receipt=false) {
  const {canceled, filePath} = await dialog.showSaveDialog(mainWindow, {
    title:'Salvar documento em PDF', defaultPath:`LunarX-Parking-${new Date().toISOString().slice(0,10)}.pdf`,
    filters:[{name:'Documento PDF', extensions:['pdf']}], properties:['showOverwriteConfirmation','createDirectory']
  });
  if (canceled || !filePath) return {status:'cancelled'};
  const pdf = await mainWindow.webContents.printToPDF(receipt
    ? {pageSize:{width:3.149606,height:11.692913},margins:{top:0.08,bottom:0.08,left:0,right:0},printBackground:true,preferCSSPageSize:false}
    : {pageSize:'A4', printBackground:true, preferCSSPageSize:false});
  if (!pdf.subarray(0,5).equals(Buffer.from('%PDF-'))) throw new Error('PDF inválido');
  const temporary = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${randomUUID()}.tmp`);
  try {await fs.writeFile(temporary, pdf, {flag:'wx'}); await fs.rename(temporary,filePath);}
  catch (error) {await fs.unlink(temporary).catch(()=>{}); throw error;}
  return {status:'saved'};
}
ipcMain.handle('lunarx:printers', async (event, action, name) => {
  if (!trusted(event) || !['list','get','set','clear','settings'].includes(action) ||
      (action==='set' ? !validName(name) : name!==undefined)) return {status:'rejected'};
  try {
    if(action==='list')return await printers.list();
    if(action==='get')return {status:'available',preferred:await printers.preferred()};
    if(action==='set')return await printers.set(name);
    if(action==='clear')return await printers.clear();
    if(process.platform!=='win32')return {status:'unavailable'};
    await shell.openExternal('ms-settings:printers');return {status:'opened'};
  }catch {return {status:'failed'};}
});
ipcMain.handle('lunarx:document', async (event, type, selection) => {
  if (!trusted(event) || !['receipt','report','receipt-pdf'].includes(type) || (type!=='receipt' && selection!==undefined)) return {status:'rejected'};
  if (printBusy) return {status:'busy'};
  printBusy=true;
  try {
    const result = type==='receipt' ? await printers.print(selection) : await savePdf(type==='receipt-pdf');
    console.info(`[document] ${type}: ${result.status}`);
    return result;
  } catch {console.warn(`[document] ${type}: failed`);return {status:'failed'};}
  finally {printBusy=false;}
});
app.whenReady().then(()=>{
  if (!isDevelopment) Menu.setApplicationMenu(null);
  protocol.handle('lunarx', request=>{
    try {
      const u=new URL(request.url), root=path.join(__dirname,'web');
      const target=path.resolve(root,'.'+decodeURIComponent(u.pathname));
      if(u.hostname!=='app'||!target.startsWith(root+path.sep)) return new Response('Not found',{status:404});
      return net.fetch(pathToFileURL(target).toString());
    } catch {return new Response('Bad request',{status:400});}
  });
  mainWindow=new BrowserWindow({width:1280,height:800,minWidth:640,minHeight:480,icon:path.join(__dirname,'icon.ico'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false,devTools:isDevelopment}});
  mainWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  mainWindow.webContents.on('will-navigate',(event,url)=>{if(url!=='lunarx://app/index.html')event.preventDefault();});
  mainWindow.webContents.on('before-input-event',(event,input)=>{
    if (input.type!=='keyDown') return;
    const key=input.key.toUpperCase();
    if (key==='F11') {event.preventDefault();mainWindow.setFullScreen(!mainWindow.isFullScreen());return;}
    if (!isDevelopment && (key==='F12' || (input.control && input.shift && ['I','J','C','K'].includes(key)))) event.preventDefault();
    if (key==='ESCAPE' && mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
  });
  mainWindow.webContents.session.on('will-download',(event,item)=>item.setSaveDialogOptions({defaultPath:item.getFilename()}));
  mainWindow.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  mainWindow.loadURL('lunarx://app/index.html');
});
app.on('window-all-closed',()=>app.quit());
