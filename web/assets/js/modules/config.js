(function(global){
'use strict';
const LX=global.LX,U=LX.utils,C=LX.config={logoDraft:null,logoRemoved:false};

C.receiptInfo=function(c){return String(c.reciboInformacoes||[c.reciboSubtitulo,c.endereco,c.contato].filter(Boolean).join('\n')||'').trim();};

C.updateLogoPreview=function(src){
  const img=U.$('cfgLogoPreview'),placeholder=U.$('cfgLogoPlaceholder'),remove=U.$('cfgLogoRemove');
  if(!img||!placeholder)return;
  if(src){img.src=src;img.hidden=false;placeholder.hidden=true;if(remove)remove.disabled=false;}
  else{img.removeAttribute('src');img.hidden=true;placeholder.hidden=false;if(remove)remove.disabled=true;}
};

C.fill=function(){
  const c=LX.store.state.config;if(!U.$('cfgParkingName'))return;
  U.$('cfgParkingName').value=c.nomeEstacionamento;
  U.$('cfgTheme').value=c.tema;
  U.$('cfgReceiptInfo').value=C.receiptInfo(c);
  U.$('cfgSpotMode').value=c.spotMode;
  C.logoDraft=null;C.logoRemoved=false;C.updateLogoPreview(c.logoApp);
  U.$('cfgBillingMode').value=c.billingMode||'INTERVAL';
  U.$('cfgBillingInterval').value=c.billingIntervalMinutes;
  U.$('cfgIntervalPrice').value=c.billingIntervalPrice;
  U.$('cfgBillingPercent').value=c.billingPercent;
  U.$('cfgBillingPercentBase').value=c.billingPercentBase;
  U.$('cfgTolerance').value=c.tolerancia;
  U.$('cfgDailyRate').value=c.dailyRate;
  U.$('cfgAutoDailyCap').checked=!!c.autoDailyCapEnabled;
  C.updatePricingVisibility();
  const b=c.backup||{};
  U.$('autoBackupEnabled').checked=!!b.enabled;
  U.$('backupScheduleType').value=b.scheduleType||'DAILY';
  U.$('backupTime').value=b.time||'18:00';
  U.$('backupWeekday').value=String(b.weekday??0);
  U.$('backupMonthDay').value=b.monthDay||1;
  U.$('backupAnnualMonth').value=b.annualMonth||1;
  U.$('backupAnnualDay').value=b.annualDay||1;
  U.$('backupOnCashClose').checked=!!b.onCashClose;
  C.updateBackupVisibility();
};

C.updatePricingVisibility=function(){
  const percent=U.$('cfgBillingMode')?.value==='PERCENT';
  U.$('cfgIntervalPriceWrap')?.classList.toggle('hidden',percent);
  U.$('cfgBillingPercentWrap')?.classList.toggle('hidden',!percent);
  U.$('cfgBillingPercentBaseWrap')?.classList.toggle('hidden',!percent);
  if(U.$('cfgIntervalPrice'))U.$('cfgIntervalPrice').required=!percent;
  if(U.$('cfgBillingPercent'))U.$('cfgBillingPercent').required=percent;
  if(U.$('cfgBillingPercentBase'))U.$('cfgBillingPercentBase').required=percent;
};

C.readLogoFile=function(file){
  if(!file)return;
  if(!String(file.type||'').startsWith('image/'))return LX.ui.toast('Selecione um arquivo de imagem válido.','danger');
  if(file.size>2.5*1024*1024)return LX.ui.toast('A imagem deve ter no máximo 2,5 MB para armazenamento offline seguro.','danger');
  const reader=new FileReader();
  reader.onerror=()=>LX.ui.toast('Não foi possível ler a imagem selecionada.','danger');
  reader.onload=()=>{const data=String(reader.result||'');if(!data.startsWith('data:image/'))return LX.ui.toast('A imagem selecionada não pôde ser validada.','danger');C.logoDraft=data;C.logoRemoved=false;C.updateLogoPreview(data);};
  reader.readAsDataURL(file);
};
C.removeLogo=function(){C.logoDraft=null;C.logoRemoved=true;C.updateLogoPreview('');};

C.savePersonalization=function(e){
  e.preventDefault();if(!LX.auth.require('settings.personalization'))return;
  const c=LX.store.state.config,before={nomeEstacionamento:c.nomeEstacionamento,tema:c.tema,logoApp:c.logoApp?'CONFIGURADA':'',reciboInformacoes:C.receiptInfo(c),spotMode:c.spotMode};
  c.nomeEstacionamento=U.capitalizeText(U.$('cfgParkingName').value)||'ESTACIONAMENTO';
  c.tema=U.$('cfgTheme').value;
  c.logoApp=C.logoRemoved?'':(C.logoDraft!==null?C.logoDraft:c.logoApp);
  c.reciboInformacoes=U.$('cfgReceiptInfo').value.trim();
  c.spotMode=U.$('cfgSpotMode').value;
  LX.store.log('PERSONALIZAÇÃO ALTERADA',{module:'Configurações',entityType:'config',entityId:'personalization',previous:before,next:{nomeEstacionamento:c.nomeEstacionamento,tema:c.tema,logoApp:c.logoApp?'CONFIGURADA':'',reciboInformacoes:c.reciboInformacoes,spotMode:c.spotMode}});
  C.logoDraft=null;C.logoRemoved=false;LX.store.save();LX.ui.applyTheme();LX.ui.toast('Personalização salva.');
};

C.savePricing=function(e){
  e.preventDefault();if(!LX.auth.require('settings.pricing'))return;
  const c=LX.store.state.config,before={billingMode:c.billingMode,billingIntervalMinutes:c.billingIntervalMinutes,billingIntervalPrice:c.billingIntervalPrice,billingPercent:c.billingPercent,billingPercentBase:c.billingPercentBase,tolerancia:c.tolerancia,dailyRate:c.dailyRate,autoDailyCapEnabled:c.autoDailyCapEnabled};
  c.billingMode=U.$('cfgBillingMode').value==='PERCENT'?'PERCENT':'INTERVAL';
  c.billingIntervalMinutes=U.clamp(parseInt(U.$('cfgBillingInterval').value,10)||60,1,1440);
  c.billingIntervalPrice=Math.max(0,U.number(U.$('cfgIntervalPrice').value));
  c.billingPercent=U.clamp(U.number(U.$('cfgBillingPercent').value),0,10000);
  c.billingPercentBase=Math.max(0,U.number(U.$('cfgBillingPercentBase').value));
  c.tolerancia=Math.max(0,parseInt(U.$('cfgTolerance').value,10)||0);
  c.dailyRate=Math.max(0,U.number(U.$('cfgDailyRate').value));
  c.autoDailyCapEnabled=U.$('cfgAutoDailyCap').checked;
  LX.store.log('PREÇOS ALTERADOS',{module:'Configurações',entityType:'config',entityId:'pricing',previous:before,next:{billingMode:c.billingMode,billingIntervalMinutes:c.billingIntervalMinutes,billingIntervalPrice:c.billingIntervalPrice,billingPercent:c.billingPercent,billingPercentBase:c.billingPercentBase,tolerancia:c.tolerancia,dailyRate:c.dailyRate,autoDailyCapEnabled:c.autoDailyCapEnabled}});
  LX.store.save();LX.ui.toast('Preços atualizados.');
};

C.addPaymentMethod=function(e){
  e.preventDefault();if(!LX.auth.require('settings.pricing'))return;
  const name=U.capitalizeText(U.$('paymentMethodName').value);
  if(!name)return;
  if(U.toUpper(name)===LX.RESERVED_PENDING)return LX.ui.toast('Pendente é reservado e não pode ser cadastrado como método financeiro.','danger');
  if(LX.store.state.config.paymentMethods.some(m=>U.toUpper(m.name)===U.toUpper(name)))return LX.ui.toast('Já existe um método com esse nome.','warning');
  const m={id:U.id('pay'),name};LX.store.state.config.paymentMethods.push(m);
  LX.store.log('MÉTODO DE PAGAMENTO CRIADO',{module:'Configurações',entityType:'payment_method',entityId:m.id,next:m});
  LX.store.save();e.target.reset();
};

C.renamePaymentMethod=async function(id){
  if(!LX.auth.require('settings.pricing'))return;
  const m=LX.store.state.config.paymentMethods.find(x=>x.id===id);if(!m)return;
  const before=U.deepClone(m);
  const value=await LX.ui.formDialog({title:'Renomear método de pagamento',html:`<form class="stack"><label>Nome<input id="pmRename" required maxlength="60" value="${U.escapeHtml(m.name)}"></label></form>`,submitLabel:'Salvar',collect:body=>U.capitalizeText(body.querySelector('#pmRename').value)});
  if(!value)return;
  if(U.toUpper(value)===LX.RESERVED_PENDING)return LX.ui.toast('Pendente é reservado e não pode ser usado como método financeiro.','danger');
  if(LX.store.state.config.paymentMethods.some(x=>x.id!==id&&U.toUpper(x.name)===U.toUpper(value)))return LX.ui.toast('Já existe um método com esse nome.','warning');
  m.name=value;LX.store.log('MÉTODO DE PAGAMENTO RENOMEADO',{module:'Configurações',entityType:'payment_method',entityId:id,previous:before,next:U.deepClone(m)});LX.store.save();
};

C.removePaymentMethod=async function(id){
  if(!LX.auth.require('settings.pricing'))return;
  const list=LX.store.state.config.paymentMethods,index=list.findIndex(x=>x.id===id);if(index<0)return;
  if(list.length<=1)return LX.ui.toast('Mantenha ao menos um método de pagamento ativo.','warning');
  const m=list[index];if(!(await LX.ui.confirm(`Remover o método ${m.name}? Registros antigos continuarão mostrando o nome usado no pagamento.`,{title:'Remover método',danger:true,confirmLabel:'Remover'})))return;
  list.splice(index,1);LX.store.log('MÉTODO DE PAGAMENTO REMOVIDO',{module:'Configurações',entityType:'payment_method',entityId:id,previous:m});LX.store.save();
};

C.movePaymentMethod=function(id,delta){
  if(!LX.auth.require('settings.pricing'))return;
  const list=LX.store.state.config.paymentMethods,index=list.findIndex(x=>x.id===id),next=index+delta;if(index<0||next<0||next>=list.length)return;
  [list[index],list[next]]=[list[next],list[index]];LX.store.log('MÉTODO DE PAGAMENTO REORDENADO',{module:'Configurações',entityType:'payment_method',entityId:id,details:`Posição ${index+1} → ${next+1}`});LX.store.save();
};

C.renderPaymentMethods=function(){
  const box=U.$('paymentMethodList');if(!box)return;box.innerHTML='';
  LX.store.activePaymentMethods().forEach((m,i,arr)=>{const d=document.createElement('div');d.className='config-row';d.innerHTML=`<div><strong>${U.escapeHtml(m.name)}</strong><small>Método ativo · posição ${i+1}</small></div><div class="actions"></div>`;const a=d.querySelector('.actions');if(LX.auth.can('settings.pricing')){
    [['↑','btn-outline',()=>C.movePaymentMethod(m.id,-1),i===0],['↓','btn-outline',()=>C.movePaymentMethod(m.id,1),i===arr.length-1],['RENOMEAR','btn-warning',()=>C.renamePaymentMethod(m.id),false],['REMOVER','btn-danger',()=>C.removePaymentMethod(m.id),arr.length<=1]].forEach(([t,cls,fn,disabled])=>{const b=document.createElement('button');b.className=`btn btn-sm ${cls}`;b.type='button';b.textContent=t;b.disabled=disabled;b.onclick=fn;a.appendChild(b);});
  }box.appendChild(d);});
};

C.specialRuleFormHtml=function(r){
  r=r||{name:'',enabled:true,dayType:'WEEKDAY',weekday:6,date:'',discountType:'FIXED',value:0,target:'PARKING',serviceIds:[],useSpecificTime:false,startTime:'08:00',endTime:'18:00'};
  const weekdays=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
  return `<form class="stack"><div class="form-grid"><label>Nome da regra<input id="sdName" required value="${U.escapeHtml(r.name||'')}"></label><label class="check-label"><input id="sdEnabled" type="checkbox" ${r.enabled!==false?'checked':''}> Regra habilitada</label><label>Aplicação<select id="sdDayType"><option value="WEEKDAY" ${r.dayType!=='DATE'?'selected':''}>Dia da semana</option><option value="DATE" ${r.dayType==='DATE'?'selected':''}>Data específica</option></select></label><label id="sdWeekdayWrap">Dia da semana<select id="sdWeekday">${weekdays.map((x,i)=>`<option value="${i}" ${Number(r.weekday)===i?'selected':''}>${x}</option>`).join('')}</select></label><label id="sdDateWrap">Data<input id="sdDate" type="date" value="${U.escapeHtml(r.date||'')}"></label><label>Tipo de desconto<select id="sdDiscountType"><option value="FIXED" ${r.discountType!=='PERCENT'?'selected':''}>Valor fixo</option><option value="PERCENT" ${r.discountType==='PERCENT'?'selected':''}>Percentual</option></select></label><label>Valor<input id="sdValue" type="number" min="0" step="0.01" value="${U.number(r.value)}" required></label><label>Alvo<select id="sdTarget"><option value="PARKING" ${r.target==='PARKING'?'selected':''}>Estacionamento</option><option value="SERVICES" ${r.target==='SERVICES'?'selected':''}>Serviços</option><option value="BOTH" ${r.target==='BOTH'?'selected':''}>Estacionamento e serviços</option></select></label><label class="check-label field-span"><input id="sdUseTime" type="checkbox" ${r.useSpecificTime?'checked':''}> Usar horário específico</label><label id="sdStartWrap">Horário inicial<input id="sdStart" type="time" value="${r.startTime||'08:00'}"></label><label id="sdEndWrap">Horário final<input id="sdEnd" type="time" value="${r.endTime||'18:00'}"></label></div><div id="sdServicesWrap"><span class="field-label">Serviços participantes</span><div class="service-grid">${LX.store.state.config.servicos.map(s=>`<label class="select-card"><input type="checkbox" name="sdService" value="${s.id}" ${(r.serviceIds||[]).includes(s.id)?'checked':''}><span><strong>${U.escapeHtml(s.nome)}</strong><small>${U.money(s.valor)}</small></span></label>`).join('')}</div><small class="muted">Sem seleção, a regra alcança todos os serviços quando o alvo incluir serviços.</small></div></form>`;
};

C.updateSpecialRuleVisibility=function(body){
  const dateMode=body.querySelector('#sdDayType').value==='DATE',target=body.querySelector('#sdTarget').value,time=body.querySelector('#sdUseTime').checked;
  body.querySelector('#sdWeekdayWrap').classList.toggle('hidden',dateMode);body.querySelector('#sdDateWrap').classList.toggle('hidden',!dateMode);
  body.querySelector('#sdServicesWrap').classList.toggle('hidden',target==='PARKING');body.querySelector('#sdStartWrap').classList.toggle('hidden',!time);body.querySelector('#sdEndWrap').classList.toggle('hidden',!time);
};

C.editSpecialRule=async function(id){
  if(!LX.auth.require('settings.pricing'))return;
  const existing=id?LX.store.state.config.specialDiscountRules.find(x=>x.id===id):null,before=existing?U.deepClone(existing):null;
  const value=await LX.ui.formDialog({title:existing?'Editar desconto automático':'Novo desconto automático',html:C.specialRuleFormHtml(existing),submitLabel:existing?'Salvar regra':'Criar regra',onReady:body=>{const update=()=>C.updateSpecialRuleVisibility(body);['sdDayType','sdTarget','sdUseTime'].forEach(x=>body.querySelector(`#${x}`).addEventListener('change',update));update();},collect:body=>({name:U.capitalizeText(body.querySelector('#sdName').value),enabled:body.querySelector('#sdEnabled').checked,dayType:body.querySelector('#sdDayType').value,weekday:parseInt(body.querySelector('#sdWeekday').value,10)||0,date:body.querySelector('#sdDate').value,discountType:body.querySelector('#sdDiscountType').value,value:Math.max(0,U.number(body.querySelector('#sdValue').value)),target:body.querySelector('#sdTarget').value,serviceIds:Array.from(body.querySelectorAll('[name="sdService"]:checked')).map(x=>x.value),useSpecificTime:body.querySelector('#sdUseTime').checked,startTime:body.querySelector('#sdStart').value||'00:00',endTime:body.querySelector('#sdEnd').value||'23:59'})});
  if(!value)return;if(value.dayType==='DATE'&&!value.date)return LX.ui.toast('Escolha a data específica da regra.','warning');
  const normalized=LX.store.normalizeSpecialDiscountRule(Object.assign({id:existing?.id||U.id('special')},value),0);
  if(existing)Object.assign(existing,normalized);else LX.store.state.config.specialDiscountRules.push(normalized);
  LX.store.log(existing?'DESCONTO AUTOMÁTICO EDITADO':'DESCONTO AUTOMÁTICO CRIADO',{module:'Configurações',entityType:'special_discount',entityId:normalized.id,previous:before,next:U.deepClone(normalized)});LX.store.save();
};

C.deleteSpecialRule=async function(id){
  if(!LX.auth.require('settings.pricing'))return;const list=LX.store.state.config.specialDiscountRules,i=list.findIndex(x=>x.id===id);if(i<0)return;const r=list[i];
  if(!(await LX.ui.confirm(`Excluir a regra ${r.name}?`,{title:'Excluir desconto automático',danger:true,confirmLabel:'Excluir'})))return;list.splice(i,1);LX.store.log('DESCONTO AUTOMÁTICO EXCLUÍDO',{module:'Configurações',entityType:'special_discount',entityId:id,previous:r});LX.store.save();
};

C.renderSpecialRules=function(){
  const box=U.$('specialDiscountList');if(!box)return;box.innerHTML='';const days=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const rows=LX.store.state.config.specialDiscountRules||[];if(!rows.length){box.innerHTML='<div class="empty-state">Nenhuma regra automática configurada.</div>';return;}
  rows.forEach(r=>{const d=document.createElement('div');d.className='config-row';const when=r.dayType==='DATE'?U.date(`${r.date}T12:00:00`):days[r.weekday];const discount=r.discountType==='PERCENT'?`${r.value}%`:U.money(r.value);d.innerHTML=`<div><strong>${U.escapeHtml(r.name)}</strong><small>${r.enabled?'Ativa':'Inativa'} · ${when}${r.useSpecificTime?` · ${r.startTime}–${r.endTime}`:' · dia inteiro'} · ${discount}</small></div><div class="actions"></div>`;if(LX.auth.can('settings.pricing'))[['EDITAR','btn-warning',()=>C.editSpecialRule(r.id)],['EXCLUIR','btn-danger',()=>C.deleteSpecialRule(r.id)]].forEach(([t,cls,fn])=>{const b=document.createElement('button');b.className=`btn btn-sm ${cls}`;b.type='button';b.textContent=t;b.onclick=fn;d.querySelector('.actions').appendChild(b);});box.appendChild(d);});
};

C.addService=function(e){
  e.preventDefault();if(!LX.auth.require('settings.services'))return;
  const name=U.capitalizeText(U.$('serviceName').value),value=Math.max(0,U.number(U.$('serviceValue').value)),hours=Math.max(0,U.number(U.$('serviceFreeHours').value));if(!name)return LX.ui.toast('Informe o nome do serviço.','danger');
  const s={id:U.id('svc'),nome:name,valor:value,horasGratis:hours};LX.store.state.config.servicos.push(s);LX.store.log('SERVIÇO CRIADO',{module:'Configurações',entityType:'service',entityId:s.id,next:s});LX.store.save();e.target.reset();
};

C.editService=async function(id){
  if(!LX.auth.require('settings.services'))return;const s=LX.store.state.config.servicos.find(x=>x.id===id);if(!s)return;const before=U.deepClone(s);
  const value=await LX.ui.formDialog({title:'Editar serviço',html:`<form class="form-grid"><label>Nome<input id="svcName" required value="${U.escapeHtml(s.nome)}"></label><label>Preço<input id="svcValue" type="number" min="0" step="0.01" value="${s.valor}"></label><label>Horas grátis<input id="svcHours" type="number" min="0" step="1" value="${s.horasGratis}"></label></form>`,submitLabel:'Salvar',collect:body=>({nome:U.capitalizeText(body.querySelector('#svcName').value),valor:Math.max(0,U.number(body.querySelector('#svcValue').value)),horasGratis:Math.max(0,U.number(body.querySelector('#svcHours').value))})});
  if(!value)return;Object.assign(s,value);LX.store.log('SERVIÇO EDITADO',{module:'Configurações',entityType:'service',entityId:s.id,previous:before,next:U.deepClone(s)});LX.store.save();
};

C.removeService=async function(id){
  if(!LX.auth.require('settings.services'))return;const i=LX.store.state.config.servicos.findIndex(x=>x.id===id);if(i<0)return;const s=LX.store.state.config.servicos[i];
  if(!(await LX.ui.confirm(`Excluir o serviço ${s.nome}?`,{title:'Excluir serviço',danger:true,confirmLabel:'Excluir'})))return;
  LX.store.state.config.servicos.splice(i,1);LX.store.state.clubPlans.forEach(p=>{p.serviceDiscounts=(p.serviceDiscounts||[]).filter(x=>x.serviceId!==s.id);p.freeServices=(p.freeServices||[]).filter(x=>x.serviceId!==s.id);if(p.globalServiceDiscount)p.globalServiceDiscount.serviceIds=(p.globalServiceDiscount.serviceIds||[]).filter(x=>x!==s.id);});
  LX.store.state.config.specialDiscountRules.forEach(r=>r.serviceIds=(r.serviceIds||[]).filter(x=>x!==s.id));
  LX.store.log('SERVIÇO EXCLUÍDO',{module:'Configurações',entityType:'service',entityId:s.id,previous:s});LX.store.save();
};

C.renderServices=function(){
  const box=U.$('serviceConfigList');if(!box)return;box.innerHTML='';LX.store.state.config.servicos.forEach(s=>{const d=document.createElement('div');d.className='config-row';d.innerHTML=`<div><strong>${U.escapeHtml(s.nome)}</strong><small>${U.money(s.valor)} · ${s.horasGratis}h grátis</small></div><div class="actions"></div>`;if(LX.auth.can('settings.services'))[['EDITAR','btn-warning',()=>C.editService(s.id)],['EXCLUIR','btn-danger',()=>C.removeService(s.id)]].forEach(([t,cls,fn])=>{const b=document.createElement('button');b.className=`btn btn-sm ${cls}`;b.textContent=t;b.onclick=fn;d.querySelector('.actions').appendChild(b);});box.appendChild(d);});
};

C.planFormHtml=function(p){
  p=p||{nome:'',ativo:true,frequencia:'MONTHLY',preco:0,parkingPerIntervalDiscount:0,parkingFixedDiscount:0,parkingPercentDiscount:0,dailyDiscountPercent:0,globalServiceDiscount:{enabled:false,type:'PERCENT',value:0,allServices:true,serviceIds:[]},serviceDiscounts:[],freeServices:[]};
  const g=p.globalServiceDiscount||{enabled:false,type:'PERCENT',value:0,allServices:true,serviceIds:[]};
  return `<form class="stack"><div class="form-grid"><label>Nome do plano<input id="planName" required value="${U.escapeHtml(p.nome)}"></label><label>Frequência<select id="planFrequency"><option value="MONTHLY" ${p.frequencia==='MONTHLY'?'selected':''}>Mensal</option><option value="WEEKLY" ${p.frequencia==='WEEKLY'?'selected':''}>Semanal</option></select></label><label>Preço por ciclo<input id="planPrice" type="number" min="0" step="0.01" value="${p.preco}"></label><label>Desconto por intervalo<input id="planPerInterval" type="number" min="0" step="0.01" value="${p.parkingPerIntervalDiscount||0}"></label><label>Desconto fixo estacionamento<input id="planFixed" type="number" min="0" step="0.01" value="${p.parkingFixedDiscount}"></label><label>Desconto estacionamento (%)<input id="planPercent" type="number" min="0" max="100" step="0.1" value="${p.parkingPercentDiscount}"></label><label>Desconto diária (%)<input id="planDaily" type="number" min="0" max="100" step="0.1" value="${p.dailyDiscountPercent}"></label><label class="check-label field-span"><input id="planActive" type="checkbox" ${p.ativo!==false?'checked':''}> Plano ativo</label></div><div class="settings-subsection"><span class="field-label">Desconto global de serviços</span><div class="form-grid"><label class="check-label"><input id="globalEnabled" type="checkbox" ${g.enabled?'checked':''}> Ativar desconto global</label><label>Tipo<select id="globalType"><option value="PERCENT" ${g.type!=='FIXED'?'selected':''}>Percentual</option><option value="FIXED" ${g.type==='FIXED'?'selected':''}>Valor fixo por serviço</option></select></label><label>Valor<input id="globalValue" type="number" min="0" step="0.01" value="${U.number(g.value)}"></label><label class="check-label"><input id="globalAll" type="checkbox" ${g.allServices!==false?'checked':''}> Todos os serviços</label></div><div class="service-grid">${LX.store.state.config.servicos.map(s=>`<label class="select-card"><input type="checkbox" name="globalService" value="${s.id}" ${(g.serviceIds||[]).includes(s.id)?'checked':''}><span><strong>${U.escapeHtml(s.nome)}</strong></span></label>`).join('')}</div></div><div><span class="field-label">Regras específicas por serviço</span><div class="benefit-editor">${LX.store.state.config.servicos.map(s=>{const d=(p.serviceDiscounts||[]).find(x=>x.serviceId===s.id)||{type:'FIXED',value:0},f=(p.freeServices||[]).find(x=>x.serviceId===s.id)||{qty:0};return `<div class="benefit-row" data-service-id="${s.id}"><strong>${U.escapeHtml(s.nome)}</strong><label>Tipo de desconto<select class="benefit-type"><option value="FIXED" ${d.type==='FIXED'?'selected':''}>Fixo (R$)</option><option value="PERCENT" ${d.type==='PERCENT'?'selected':''}>Percentual (%)</option></select></label><label>Desconto<input class="benefit-value" type="number" min="0" step="0.01" value="${d.value||0}"></label><label>Usos grátis/ciclo<input class="benefit-free" type="number" min="0" step="1" value="${f.qty||0}"></label></div>`;}).join('')}</div><small class="muted">Regra específica ou cota gratuita prevalece sobre o desconto global do mesmo serviço.</small></div></form>`;
};

C.editPlan=async function(id){
  if(!LX.auth.require('club.plans'))return;const existing=id?LX.store.state.clubPlans.find(x=>x.id===id):null,before=existing?U.deepClone(existing):null;
  const value=await LX.ui.formDialog({title:existing?'Editar plano do clube':'Novo plano do clube',html:C.planFormHtml(existing),submitLabel:existing?'Salvar plano':'Criar plano',collect:body=>{const discounts=[],free=[];body.querySelectorAll('.benefit-row').forEach(r=>{const serviceId=r.dataset.serviceId,type=r.querySelector('.benefit-type').value,val=Math.max(0,U.number(r.querySelector('.benefit-value').value)),qty=Math.max(0,parseInt(r.querySelector('.benefit-free').value,10)||0);if(val>0)discounts.push({serviceId,type,value:val});if(qty>0)free.push({serviceId,qty});});return{nome:U.capitalizeText(body.querySelector('#planName').value),ativo:body.querySelector('#planActive').checked,frequencia:body.querySelector('#planFrequency').value,preco:Math.max(0,U.number(body.querySelector('#planPrice').value)),parkingPerIntervalDiscount:Math.max(0,U.number(body.querySelector('#planPerInterval').value)),parkingFixedDiscount:Math.max(0,U.number(body.querySelector('#planFixed').value)),parkingPercentDiscount:U.clamp(U.number(body.querySelector('#planPercent').value),0,100),dailyDiscountPercent:U.clamp(U.number(body.querySelector('#planDaily').value),0,100),globalServiceDiscount:{enabled:body.querySelector('#globalEnabled').checked,type:body.querySelector('#globalType').value,value:Math.max(0,U.number(body.querySelector('#globalValue').value)),allServices:body.querySelector('#globalAll').checked,serviceIds:Array.from(body.querySelectorAll('[name="globalService"]:checked')).map(x=>x.value)},serviceDiscounts:discounts,freeServices:free};}});
  if(!value)return;if(existing)Object.assign(existing,value);else LX.store.state.clubPlans.push(Object.assign({id:U.id('plan')},value));const plan=existing||LX.store.state.clubPlans.at(-1);LX.store.log(existing?'PLANO DO CLUBE EDITADO':'PLANO DO CLUBE CRIADO',{module:'Clube',entityType:'club_plan',entityId:plan.id,previous:before,next:U.deepClone(plan)});LX.store.save();
};

C.deletePlan=async function(id){
  if(!LX.auth.require('club.plans'))return;const p=LX.store.state.clubPlans.find(x=>x.id===id);if(!p)return;if(LX.store.state.club.some(m=>m.planId===id))return LX.ui.toast('Este plano possui membros vinculados. Desative-o ou mova os membros antes de excluir.','warning');if(!(await LX.ui.confirm(`Excluir o plano ${p.nome}?`,{title:'Excluir plano',danger:true,confirmLabel:'Excluir'})))return;LX.store.state.clubPlans=LX.store.state.clubPlans.filter(x=>x.id!==id);LX.store.log('PLANO DO CLUBE EXCLUÍDO',{module:'Clube',entityType:'club_plan',entityId:p.id,previous:p});LX.store.save();
};

C.renderPlans=function(){
  const box=U.$('clubPlanList');if(!box)return;box.innerHTML='';LX.store.state.clubPlans.forEach(p=>{const d=document.createElement('div');d.className='config-row';const g=p.globalServiceDiscount||{};d.innerHTML=`<div><strong>${U.escapeHtml(p.nome)}</strong><small>${p.frequencia==='WEEKLY'?'Semanal':'Mensal'} · ${U.money(p.preco)} · ${p.ativo?'Ativo':'Inativo'}${g.enabled?` · global ${g.type==='PERCENT'?`${g.value}%`:U.money(g.value)}`:''}</small></div><div class="actions"></div>`;if(LX.auth.can('club.plans'))[['EDITAR','btn-warning',()=>C.editPlan(p.id)],['EXCLUIR','btn-danger',()=>C.deletePlan(p.id)]].forEach(([t,cls,fn])=>{const b=document.createElement('button');b.className=`btn btn-sm ${cls}`;b.textContent=t;b.onclick=fn;d.querySelector('.actions').appendChild(b);});box.appendChild(d);});
};

C.updateBackupVisibility=function(){
  const on=U.$('autoBackupEnabled')?.checked,root=U.$('backupScheduleControls');root?.classList.toggle('hidden',!on);if(!on)return;
  const type=U.$('backupScheduleType').value;
  U.$('backupTimeWrap')?.classList.remove('hidden');
  U.$('backupWeekdayWrap')?.classList.toggle('hidden',type!=='WEEKLY');
  U.$('backupMonthDayWrap')?.classList.toggle('hidden',type!=='MONTHLY');
  U.$('backupAnnualMonthWrap')?.classList.toggle('hidden',type!=='ANNUAL');
  U.$('backupAnnualDayWrap')?.classList.toggle('hidden',type!=='ANNUAL');
};

C.saveBackupSettings=function(e){
  e.preventDefault();if(!LX.auth.require('backup.manage'))return;const b=LX.store.state.config.backup,before=U.deepClone(b);Object.assign(b,{enabled:U.$('autoBackupEnabled').checked,scheduleType:U.$('backupScheduleType').value,time:U.$('backupTime').value||'18:00',weekday:U.clamp(parseInt(U.$('backupWeekday').value,10)||0,0,6),monthDay:U.clamp(parseInt(U.$('backupMonthDay').value,10)||1,1,31),annualMonth:U.clamp(parseInt(U.$('backupAnnualMonth').value,10)||1,1,12),annualDay:U.clamp(parseInt(U.$('backupAnnualDay').value,10)||1,1,31),onCashClose:U.$('backupOnCashClose').checked});LX.store.state.meta.lastAutoBackupOccurrence=null;LX.store.log('AGENDAMENTO DE BACKUP ALTERADO',{module:'Backup',entityType:'backup_config',entityId:'schedule',previous:before,next:U.deepClone(b)});LX.store.save();C.updateBackupVisibility();LX.backup.scheduleCheck();LX.ui.toast('Agendamento de backup salvo.');
};

C.applySectionAccess=function(){const map={personalizationPanel:'settings.personalization',pricingPanel:'settings.pricing',servicesPanel:'settings.services',clubPlansPanel:'club.plans',usersPanel:'users.manage',backupPanel:'backup.manage'};Object.entries(map).forEach(([id,p])=>{const el=U.$(id);if(el)el.hidden=!LX.auth.can(p);});};
C.closePanels=function(){U.qsa('#tab-config details.accordion').forEach(panel=>{panel.open=false;});};
C.render=function(resetPanels){LX.printing.updatePrinterPreference().catch(()=>{});C.fill();C.renderPaymentMethods();C.renderSpecialRules();C.renderServices();C.renderPlans();LX.auth.renderUsers();C.applySectionAccess();if(resetPanels)C.closePanels();};

C.bind=function(){
  U.$('configurePrinterBtn').addEventListener('click',()=>LX.printing.configurePrinter());
  U.$('forgetPrinterBtn').addEventListener('click',()=>LX.printing.forgetPrinter());
  U.$('personalizationForm').addEventListener('submit',C.savePersonalization);
  U.$('pricingForm').addEventListener('submit',C.savePricing);
  U.$('cfgBillingMode').addEventListener('change',C.updatePricingVisibility);
  U.$('paymentMethodForm').addEventListener('submit',C.addPaymentMethod);
  U.$('newSpecialDiscountBtn').addEventListener('click',()=>C.editSpecialRule(null));
  U.$('serviceForm').addEventListener('submit',C.addService);
  U.$('newClubPlanBtn').addEventListener('click',()=>C.editPlan(null));
  U.$('newUserBtn').addEventListener('click',LX.auth.createUser);
  U.$('autoBackupEnabled').addEventListener('change',C.updateBackupVisibility);
  U.$('backupScheduleType').addEventListener('change',C.updateBackupVisibility);
  U.$('backupSettingsForm').addEventListener('submit',C.saveBackupSettings);
  U.$('exportBackupBtn').addEventListener('click',()=>LX.backup.exportManual());
  U.$('importBackupInput').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(f)LX.backup.importFile(f);e.target.value='';});
  const logoInput=U.$('cfgLogoFile'),drop=U.$('parkingLogoDropzone');
  logoInput.addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(f)C.readLogoFile(f);e.target.value='';});
  U.$('cfgLogoRemove').addEventListener('click',e=>{e.stopPropagation();C.removeLogo();});
  drop.addEventListener('click',e=>{if(e.target===drop||e.target.closest('.logo-preview-shell')||e.target.closest('.logo-uploader-copy>div:first-child'))logoInput.click();});
  drop.addEventListener('keydown',e=>{if(e.target!==drop)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();logoInput.click();}});
  ['dragenter','dragover'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.add('dragging');}));
  ['dragleave','drop'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.remove('dragging');}));
  drop.addEventListener('drop',e=>{const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)C.readLogoFile(f);});
};
})(window);
