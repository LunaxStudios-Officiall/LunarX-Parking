(function(global){
'use strict';
const LX=global.LX,U=LX.utils,PR=LX.printing={};
PR.identity=function(){const c=LX.store.state.config,info=String(c.reciboInformacoes||[c.reciboSubtitulo,c.endereco,c.contato].filter(Boolean).join('\n')||'').trim(),safeInfo=U.escapeHtml(info).replace(/\r?\n/g,'<br>');return`${c.logoApp?`<img class="print-logo" src="${U.escapeHtml(c.logoApp)}" alt="">`:''}<div class="print-title">${U.escapeHtml(c.nomeEstacionamento)}</div>${safeInfo?`<div class="print-additional-info">${safeInfo}</div>`:''}`;};
PR.wrap=function(title,body,footer){return`<article class="print-document">${PR.identity()}<div class="print-divider"></div><h1 class="print-doc-title">${U.escapeHtml(title)}</h1>${body}<div class="print-divider"></div><div class="print-footer">${U.escapeHtml(footer||'Obrigado pela preferência.')}</div></article>`;};
PR.row=(label,value)=>`<div class="print-row"><span>${U.escapeHtml(label)}</span><strong>${U.escapeHtml(String(value==null?'—':value))}</strong></div>`;
PR.modeLabel=m=>U.toUpper(m)==='DIARIA'?'DIÁRIA':U.toUpper(m)==='SERVICOS'||U.toUpper(m)==='LAVAGEM'?'SERVIÇOS':m||'—';
PR.payName=r=>U.cleanText(r?.paymentMethodName||r?.formaPgto||r?.metodo||'—');
// Presentation normalization never changes the exact queue identifier used by IPC.
PR.printerIdentity=function(printer){
  const name=String(printer?.name||'').trim(),friendly=String(printer?.displayName||'').trim()||name;
  const normalize=v=>v.normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
  return {label:friendly,queue:normalize(friendly)===normalize(name)?'':name};
};
// Native dialog provides keyboard focus containment and Escape handling.
PR.choosePrinter=function(initial,reason,configure=false){
  const api=global.lunarxDesktop,d=U.$('printerDialog'),select=U.$('printerSelect'),message=U.$('printerMessage'),remember=U.$('printerRemember'),submit=U.$('printerSubmit');
  const previous=document.activeElement;
  let current=initial,loading=false,finished=false;
  remember.checked=true;remember.parentElement.hidden=configure;
  U.$('printerPdf').hidden=configure;
  submit.textContent=configure?'Usar esta impressora':'Imprimir';
  const showSelection=()=>{const p=(current.printers||[]).find(p=>p.name===select.value),identity=PR.printerIdentity(p);select.title=p?identity.label+(identity.queue?` — ${identity.queue}`:''):'';U.$('printerSelectedName').textContent=select.title;};
  const render=()=>{
    select.innerHTML='';
    const option=document.createElement('option');option.value='';option.textContent='Selecione uma impressora';select.appendChild(option);
    (current.printers||[]).forEach(p=>{const o=document.createElement('option');o.value=p.name;const identity=PR.printerIdentity(p);o.textContent=identity.label+(identity.queue?` — ${identity.queue}`:'')+(p.isDefault?' · Padrão do Windows':'');o.title=o.textContent;select.appendChild(o);});
    const list=current.printers||[],suggestion=list.find(p=>p.name===current.preferred?.name)||list.find(p=>p.isDefault)||(list.length===1?list[0]:null);
    select.value=suggestion?.name||'';
    const state=current.status!=='available'?(current.reason||'Não foi possível consultar as impressoras do Windows.'):!list.length?'Nenhuma impressora instalada foi encontrada no Windows. Instale ou conecte a impressora e atualize a lista.':'';
    message.textContent=[reason,state,current.preferred?`Preferência do aplicativo: ${current.preferred.displayName}.`:'',configure?'Esta escolha será salva somente para o LunarX Parking.':''].filter(Boolean).join(' ');
    select.disabled=loading||!list.length;submit.disabled=loading||!select.value;showSelection();
  };
  return new Promise(resolve=>{
    const done=v=>{if(finished)return;finished=true;d.close();d.oncancel=null;d.onclose=null;previous?.focus?.();resolve(v);};
    select.onchange=()=>{submit.disabled=loading||!select.value;showSelection();};
    submit.onclick=()=>{if(!submit.disabled)done({status:'selected',name:select.value,remember:remember.checked});};
    U.$('printerCancel').onclick=()=>done({status:'cancelled'});
    U.$('printerPdf').onclick=()=>done({status:'pdf'});
    U.$('printerRefresh').onclick=async()=>{
      if(loading)return;loading=true;submit.disabled=true;U.$('printerRefresh').disabled=true;
      const selected=select.value;
      try{current=await api.listPrinters();}catch{current={status:'unavailable',printers:[]};}
      finally{loading=false;U.$('printerRefresh').disabled=false;}
      if(finished)return;
      render();if(current.printers?.some(p=>p.name===selected)){select.value=selected;submit.disabled=false;showSelection();}
    };
    U.$('printerWindows').onclick=async()=>{try{const r=await api.openWindowsPrinters();if(r.status!=='opened')LX.ui.toast('Não foi possível abrir as impressoras do Windows.','warning');}catch{LX.ui.toast('Abra Impressoras e scanners nas configurações do Windows.','warning');}};
    d.oncancel=e=>{e.preventDefault();done({status:'cancelled'});};
    d.onclose=()=>{if(!d.open)done({status:'cancelled'});};
    render();d.showModal();select.focus();
  });
};
PR.receiptFlow=async function(){
  const api=global.lunarxDesktop;
  let list=await api.listPrinters(),reason='',selection;
  const saved=list.printers?.find(p=>p.name===list.preferred?.name);
  if(list.status==='available'&&saved)selection={status:'selected',name:saved.name,remember:false};
  else if(list.preferred)reason='A impressora preferida não está disponível. Conecte-a ou escolha outra impressora.';
  for(;;){
    selection=selection||await PR.choosePrinter(list,reason);
    if(selection.status==='cancelled')return selection;
    if(selection.status==='pdf')return api.saveReceiptPdf();
    const result=await api.printReceipt({name:selection.name,remember:selection.remember});
    if(result.status==='submitted')return result;
    if(result.status==='busy')return result;
    reason=result.reason||'Não foi possível enviar o comprovante. Atualize a lista ou escolha uma impressora.';
    list=await api.listPrinters();selection=null;
  }
};
PR.configurePrinter=async function(){
  if(PR.busy)return LX.ui.toast('Aguarde o documento anterior.','warning');
  PR.busy=true;
  try{
    const api=global.lunarxDesktop,selection=await PR.choosePrinter(await api.listPrinters(),'',true);
    if(selection.status==='selected'){
      const r=await api.setPreferredPrinter(selection.name);
      LX.ui.toast(r.status==='saved'?'Impressora do aplicativo atualizada.':'Não foi possível salvar a impressora.',r.status==='saved'?'success':'warning');
    }
    await PR.updatePrinterPreference();
  }catch{LX.ui.toast('Não foi possível configurar a impressora.','danger');}finally{PR.busy=false;}
};
PR.updatePrinterPreference=async function(){
  const panel=U.$('printerPreferencePanel');if(!panel)return;
  panel.hidden=!global.lunarxDesktop;
  if(!global.lunarxDesktop)return;
  const r=await global.lunarxDesktop.getPreferredPrinter();
  const identity=PR.printerIdentity(r.preferred);
  U.$('printerPreferenceStatus').textContent=r.preferred?'Impressora selecionada':'Nenhuma impressora configurada';
  U.$('printerPreferenceLabel').textContent=identity.label;
  U.$('printerPreferenceLabel').hidden=!r.preferred;
  const queue=U.$('printerPreferenceQueue');queue.textContent=identity.queue?`Fila: ${identity.queue}`:'';queue.hidden=!identity.queue;
  U.$('forgetPrinterBtn').disabled=!r.preferred;
};
PR.forgetPrinter=async function(){
  if(PR.busy)return LX.ui.toast('Aguarde o documento anterior.','warning');
  try{const r=await global.lunarxDesktop.clearPreferredPrinter();if(r.status!=='cleared')throw Error();await PR.updatePrinterPreference();LX.ui.toast('Preferência de impressora removida.');}catch{LX.ui.toast('Não foi possível remover a preferência.','danger');}
};
PR.printHtml=function(html,type){
  const area=U.$('printArea');if(!area)return;
  if(PR.busy){LX.ui.toast('Aguarde o documento anterior.','warning');return;}
  PR.busy=true;area.innerHTML=html;
  const clear=()=>{area.innerHTML='';document.body.classList.remove('lx-pdf-report');global.removeEventListener('afterprint',clear);PR.busy=false;};
  if(global.lunarxDesktop)return (async()=>{
    try{
      if(type==='report')document.body.classList.add('lx-pdf-report');
      await document.fonts.ready;
      await Promise.all(Array.from(area.querySelectorAll('img')).map(img=>img.decode?img.decode().catch(()=>{}):Promise.resolve()));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const r=type==='report'?await global.lunarxDesktop.saveReportPdf():await PR.receiptFlow();
      if(r.status==='saved')LX.ui.toast('PDF salvo.');
      else if(r.status==='submitted'){LX.ui.toast('Comprovante enviado à fila de impressão.');if(r.preferenceWarning)LX.ui.toast(r.preferenceWarning,'warning');}
      else if(r.status!=='cancelled')LX.ui.toast(r.status==='busy'?'Aguarde o documento anterior.':'Não foi possível gerar o documento.','danger');
    }catch{LX.ui.toast('Não foi possível gerar o documento.','danger');}finally{clear();}
  })();
  global.addEventListener('afterprint',clear,{once:true});
  setTimeout(()=>{try{global.print();setTimeout(()=>{if(area.innerHTML)clear();},2500);}catch{clear();LX.ui.toast('Não foi possível abrir a impressão.','danger');}},40);
};
PR.entry=function(v){PR.printHtml(PR.wrap('COMPROVANTE DE ENTRADA',`<div class="print-highlight">VAGA ${U.escapeHtml(v.vaga)}</div>${PR.row('PLACA',U.formatPlate(v.placa))}${PR.row('MODELO',v.modelo)}${PR.row('COR',v.cor)}${PR.row('MODO',PR.modeLabel(v.modoEntrada))}${PR.row('ENTRADA',U.dateTime(v.entrada))}${(v.servicosSolicitados||[]).length?PR.row('SERVIÇOS',v.servicosSolicitados.map(s=>s.nome).join(', ')):''}`));};
PR.exit=function(v,pricing){const r=pricing||{},discount=U.number(v.descontoAplicado)||(U.number(r.parkingDiscount)+U.number(r.serviceDiscount)+U.number(r.specialDiscount)),pending=U.toUpper(PR.payName(v))===LX.RESERVED_PENDING,special=(r.specialRuleApplications||[]).map(x=>x.name).join(', ');PR.printHtml(PR.wrap('RECIBO DE SAÍDA',`${PR.row('PLACA',U.formatPlate(v.placa))}${PR.row('ENTRADA',U.dateTime(v.entrada))}${PR.row('SAÍDA',U.dateTime(v.saida))}${PR.row('MODO',PR.modeLabel(v.modoEntrada))}${(v.servicosSolicitados||[]).length?PR.row('SERVIÇOS',v.servicosSolicitados.map(s=>s.nome).join(', ')):''}${r.autoDailyApplied?PR.row('COBRANÇA','DIÁRIA APLICADA AUTOMATICAMENTE'):''}${discount>0?PR.row('DESCONTOS',U.money(discount)):''}${special?PR.row('REGRA AUTOMÁTICA',special):''}${v.priorDebtSettlement?PR.row('DÍVIDA ANTERIOR QUITADA',U.money(v.priorDebtSettlement)):''}${PR.row(pending?'STATUS':'PAGAMENTO',pending?'PENDENTE':PR.payName(v))}<div class="print-highlight">${pending?'A RECEBER ':'TOTAL '}${U.money(v.valorPago)}</div>`,pending?'Valor registrado como pendência.':'Obrigado pela preferência.'));};
PR.monthly=function(m,mov){const months=Math.max(1,parseInt(mov?.months||1,10)||1);PR.printHtml(PR.wrap('RECIBO DE MENSALIDADE',`${PR.row('CLIENTE',m.nome)}${PR.row('PLACA',U.formatPlate(m.placa))}${PR.row('DATA',U.dateTime(mov.data))}${PR.row('MESES',months)}${mov.periodStart&&mov.periodEnd?PR.row('PERÍODO',`${U.date(mov.periodStart)} a ${U.date(mov.periodEnd)}`):''}${PR.row('PAGAMENTO',PR.payName(mov))}<div class="print-highlight">${U.money(mov.valor)}</div>`));};
PR.club=function(m,mov,plan){plan=plan||LX.store.state.clubPlans.find(p=>p.id===(mov?.planId||m.planId));const hist=mov?.periodId&&(m.paymentHistory||[]).find(h=>h.periodId===mov.periodId),ps=mov?.periodStart||hist?.periodStart||((!mov||mov.periodId===m.currentPeriod?.id)&&m.currentPeriod?.start),pe=mov?.periodEnd||hist?.periodEnd||((!mov||mov.periodId===m.currentPeriod?.id)&&m.currentPeriod?.end),count=mov?.periodCount||hist?.periodCount||m.currentPeriod?.periodCount||1,planName=mov?.planName||plan?.nome||'—';PR.printHtml(PR.wrap('RECIBO DO CLUBE',`${PR.row('MEMBRO',m.nome)}${PR.row('PLANO',planName)}${PR.row(plan?.frequencia==='WEEKLY'?'PERÍODOS SEMANAIS':'MESES',count)}${ps&&pe?PR.row('PERÍODO',`${U.date(ps)} a ${U.date(pe)}`):''}${PR.row('DATA',U.dateTime(mov?.data||new Date()))}${PR.row('PAGAMENTO',PR.payName(mov))}<div class="print-highlight">${U.money(mov?.valor??plan?.preco??0)}</div>`));};
PR.closure=function(c){const by=c.totaisPorMetodo||{},received=U.number(c.totalRecebido??c.totais?.geral),obs=c.observacoes||c.ajustes||[],mov=(c.movimentacoes||[]).filter(m=>['SAIDA','ENTRADA'].includes(m.tipo)),methods=Object.entries(by).map(([name,value])=>PR.row(name.toUpperCase(),U.money(value))).join('');PR.printHtml(PR.wrap('FECHAMENTO DE CAIXA',`${PR.row('DATA',U.dateTime(c.dataHora))}${PR.row('OPERADOR',c.usuarioFechamento||'—')}${methods}${PR.row('QUITAÇÕES DE PENDÊNCIA',U.money(c.settlementRevenue||0))}${PR.row('PENDÊNCIAS EM ABERTO',`${U.money(c.pendingReceivables||0)} · ${c.pendingCount||0} ocorrência(s)`)}<div class="print-highlight">RECEBIDO ${U.money(received)}</div>${mov.length?`<h2 class="print-section-title">SANGRIAS / REFORÇOS</h2>${mov.map(m=>PR.row(`${m.tipo==='SAIDA'?'SANGRIA':'REFORÇO'} · ${m.motivo}`,`${m.tipo==='SAIDA'?'-':'+'} ${U.money(m.valor)}`)).join('')}`:''}${obs.length?`<h2 class="print-section-title">OBSERVAÇÕES</h2>${obs.map(o=>`<div class="print-note"><strong>${U.escapeHtml(o.autor||'')}</strong><span>${U.escapeHtml(o.texto)}</span></div>`).join('')}`:''}`,'Fechamento arquivado no sistema.'),'report');};
PR.report=function(title,lines,extraHtml){PR.printHtml(PR.wrap(title,`${(lines||[]).map(x=>PR.row(x.label,x.value)).join('')}${extraHtml||''}`,'Relatório gerado localmente.'),'report');};
})(window);
