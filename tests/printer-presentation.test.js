'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const window={LX:{utils:{}}};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../web/assets/js/services/printing.js'),'utf8'),{window});const identity=window.LX.printing.printerIdentity;
test('identidade visual não repete nome equivalente e preserva fila exata',()=>{const printer={name:'  FILA São Paulo ',displayName:'Fila  São Paulo'};const x=identity(printer);assert.equal(x.label,'Fila  São Paulo');assert.equal(x.queue,'');assert.equal(printer.name,'  FILA São Paulo ')});
test('nome amigável distinto mostra conexão sem trocar identificador',()=>{const p={name:'\\\\servidor\\EPSON_02',displayName:'Comprovantes da recepção'},x=identity(p);assert.equal(x.label,p.displayName);assert.equal(x.queue,p.name)});
test('fila sem displayName e preferência vazia têm apresentação segura',()=>{assert.equal(identity({name:'Fila única'}).label,'Fila única');assert.equal(identity({name:'Fila única'}).queue,'');assert.equal(identity(null).label,'')});
