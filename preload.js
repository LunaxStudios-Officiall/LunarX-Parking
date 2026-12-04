'use strict';
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('lunarxDesktop', Object.freeze({
  printReceipt: selection => ipcRenderer.invoke('lunarx:document','receipt',selection),
  listPrinters: () => ipcRenderer.invoke('lunarx:printers','list'),
  getPreferredPrinter: () => ipcRenderer.invoke('lunarx:printers','get'),
  setPreferredPrinter: name => ipcRenderer.invoke('lunarx:printers','set',name),
  clearPreferredPrinter: () => ipcRenderer.invoke('lunarx:printers','clear'),
  openWindowsPrinters: () => ipcRenderer.invoke('lunarx:printers','settings'),
  saveReceiptPdf: () => ipcRenderer.invoke('lunarx:document','receipt-pdf'),
  saveReportPdf: () => ipcRenderer.invoke('lunarx:document','report')
}));
