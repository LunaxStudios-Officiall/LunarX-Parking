'use strict';
// OS access stays in main. Preferences never enter the parking database/backups.
const fs = require('fs/promises');
const path = require('path');
const {randomUUID} = require('crypto');
function validName(name) { return typeof name==='string' && name.length>0 && name.length<=1024 && !/[\x00-\x1f]/.test(name); }
function createPrinterService({webContents, userData, timeoutMs=30000, enumerationTimeoutMs=10000}) {
  const file=path.join(userData,'receipt-printer.json');
  let busy=false;
  async function preferred() {
    try { const p=JSON.parse(await fs.readFile(file,'utf8')); return p.version===1 && validName(p.name) ? {name:p.name,displayName:typeof p.displayName==='string'?p.displayName:p.name} : null; }
    catch { return null; }
  }
  async function save(p) {
    await fs.mkdir(userData,{recursive:true});
    const tmp=file+'.'+randomUUID()+'.tmp';
    try {await fs.writeFile(tmp,JSON.stringify({version:1,name:p.name,displayName:p.displayName}),{flag:'wx',mode:0o600});await fs.rename(tmp,file);}
    finally {await fs.unlink(tmp).catch(()=>{});}
  }
  async function list() {
    let timer;
    try {
      const printers=await Promise.race([webContents().getPrintersAsync(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('enumeration_timeout')),enumerationTimeoutMs);})]);
      return {status:'available',printers:printers.filter(p=>validName(p.name)).map(p=>({name:p.name,displayName:String(p.displayName||p.name),isDefault:!!p.isDefault})),preferred:await preferred()};
    } catch {return {status:'unavailable',reason:'Não foi possível consultar as impressoras do Windows. Verifique o serviço de impressão e atualize a lista.',printers:[],preferred:await preferred()};}
    finally {clearTimeout(timer);}
  }
  async function clear() {if(busy)return {status:'busy'};busy=true;try {await fs.unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;});return {status:'cleared'};}finally{busy=false;}}
  async function set(name) {
    if(busy)return {status:'busy'};
    if(!validName(name))return {status:'rejected'};
    busy=true;
    try {const result=await list(),p=result.printers.find(p=>p.name===name);
      if(!p)return {status:'unavailable'};
      await save(p);return {status:'saved'};
    } finally {busy=false;}
  }
  async function print(args) {
    if(!args || Object.keys(args).some(k=>!['name','remember'].includes(k)) || !validName(args.name) || typeof args.remember!=='boolean')return {status:'rejected'};
    if(busy)return {status:'busy'};
    busy=true;
    try {
      const result=await list();
      if(result.status!=='available')return result;
      const p=result.printers.find(p=>p.name===args.name);
      if(!p)return {status:'unavailable',reason:'A impressora selecionada não está mais disponível. Atualize a lista ou escolha outra impressora.'};
      const outcome=await new Promise(resolve=>{
        let settled=false;
        const done=r=>{if(settled)return;settled=true;clearTimeout(timer);resolve(r);};
        const timer=setTimeout(()=>done({status:'timed_out',reason:'A fila não confirmou o envio. O comprovante pode estar na fila. Confira a fila antes de clicar em Imprimir novamente.'}),timeoutMs);
        try {webContents().print({silent:true,deviceName:p.name,printBackground:true,usePrinterDefaultPageSize:true},(ok,reason)=>{
          if(!ok)console.warn('[receipt] submission failed',['Invalid printer settings','Print job canceled','Print job failed'].includes(reason)?reason:'unspecified driver error');
          done(ok?{status:'submitted'}:{status:'failed',reason:'O Windows recusou o envio. Verifique a fila, a conexão e o driver; escolha uma impressora e tente novamente.'});
        });}catch {done({status:'failed',reason:'Não foi possível enviar à fila de impressão. Confira o driver e escolha uma impressora.'});}
      });
      if(outcome.status==='submitted' && args.remember) {
        try {await save(p);}catch {outcome.preferenceWarning='O comprovante foi enviado, mas não foi possível lembrar a impressora.';}
      }
      return outcome;
    } finally {busy=false;}
  }
  return {list,preferred,set,clear,print};
}
module.exports={createPrinterService,validName};
