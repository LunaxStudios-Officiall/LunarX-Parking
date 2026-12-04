(function(global){
'use strict';
const LX=global.LX,U=LX.utils,UI=LX.ui={};
UI.toast=function(message,type,action){const host=U.$('toastHost');if(!host)return;const el=document.createElement('div');const kind=type||'success';el.className=`toast toast-${kind}`;el.setAttribute('role',kind==='danger'?'alert':'status');el.innerHTML=`<div class="toast-copy"><strong>${kind==='danger'?'Erro':kind==='warning'?'Atenção':kind==='info'?'Informação':'Concluído'}</strong><span>${U.escapeHtml(message)}</span></div>`;if(action&&action.label&&typeof action.onClick==='function'){const b=document.createElement('button');b.className='toast-action';b.textContent=action.label;b.onclick=()=>{action.onClick();el.remove();};el.appendChild(b);}const close=document.createElement('button');close.className='toast-close';close.type='button';close.setAttribute('aria-label','Fechar notificação');close.textContent='×';close.onclick=()=>el.remove();el.appendChild(close);host.appendChild(el);requestAnimationFrame(()=>el.classList.add('show'));setTimeout(()=>{if(el.isConnected){el.classList.remove('show');setTimeout(()=>el.remove(),220);}},action?9000:4200);};
UI.openDialog=id=>{const d=U.$(id);if(!d)return;if(typeof d.showModal==='function'&&!d.open)d.showModal();else d.setAttribute('open','open');};
UI.closeDialog=id=>{const d=U.$(id);if(!d)return;if(typeof d.close==='function'&&d.open)d.close();else d.removeAttribute('open');};
UI.formDialog=function(options){const d=U.$('genericDialog'),title=U.$('genericDialogTitle'),body=U.$('genericDialogBody'),submit=U.$('genericDialogSubmit'),cancel=U.$('genericDialogCancel');title.textContent=options.title||'Editar';body.innerHTML=options.html||'';submit.textContent=options.submitLabel||'Salvar';submit.className=`btn ${options.danger?'btn-danger':'btn-primary'}`;U.applyMasks(body);if(options.onReady)options.onReady(body);UI.openDialog('genericDialog');return new Promise(resolve=>{let settled=false;const done=v=>{if(settled)return;settled=true;submit.onclick=null;cancel.onclick=null;d.oncancel=null;UI.closeDialog('genericDialog');resolve(v);};submit.onclick=async()=>{try{const form=body.querySelector('form');if(form&&!form.reportValidity())return;const result=options.collect?await options.collect(body):new FormData(form||document.createElement('form'));if(result===false)return;done(result);}catch(e){UI.toast(e.message||'Não foi possível concluir.','danger');}};cancel.onclick=()=>done(null);d.oncancel=e=>{e.preventDefault();done(null);};});};
UI.confirm=function(message,opts){opts=opts||{};return UI.formDialog({title:opts.title||'Confirmar ação',html:`<div class="confirm-message"><span class="confirm-icon">${opts.danger?'!':'?'}</span><p>${U.escapeHtml(message)}</p></div>`,submitLabel:opts.confirmLabel||'Confirmar',danger:!!opts.danger,collect:()=>true});};
UI.info=function(title,message){return UI.formDialog({title,html:`<div class="info-message">${U.escapeHtml(message)}</div>`,submitLabel:'Fechar',collect:()=>true});};
UI.choosePayment=function(opts){
  opts=opts||{};
  const methods=LX.store.activePaymentMethods().map(m=>({id:m.id,name:m.name}));
  if(opts.allowPending)methods.push({id:'',name:LX.RESERVED_PENDING,reserved:'PENDING'});
  if(!methods.length){UI.toast('Nenhum método de pagamento ativo está configurado.','danger');return Promise.resolve(null);}
  const d=U.$('paymentDialog'),box=U.$('paymentOptions'),title=U.$('paymentDialogTitle');
  title.textContent=opts.title||'Forma de pagamento';
  box.innerHTML='';
  UI.openDialog('paymentDialog');
  return new Promise(resolve=>{
    let done=false;
    const finish=v=>{if(done)return;done=true;d.oncancel=null;UI.closeDialog('paymentDialog');resolve(v);};
    methods.forEach((m,index)=>{
      const b=document.createElement('button');
      b.type='button';
      b.className='payment-option';
      const icon=m.reserved==='PENDING'?'…':index===0?'R$':'◇';
      b.innerHTML=`<span class="payment-icon">${icon}</span><strong>${U.escapeHtml(m.name)}</strong>`;
      b.onclick=()=>finish(m);
      box.appendChild(b);
    });
    U.$('paymentCancel').onclick=()=>finish(null);
    d.oncancel=e=>{e.preventDefault();finish(null);};
  });
};
UI.applyTheme=function(){const c=LX.store.state.config;document.documentElement.dataset.theme=c.tema==='LIGHT'?'light':'dark';};
UI.openDrawer=function(){U.$('appDrawer').classList.add('open');U.$('drawerBackdrop').classList.add('show');U.$('menuButton').setAttribute('aria-expanded','true');};
UI.closeDrawer=function(){U.$('appDrawer').classList.remove('open');U.$('drawerBackdrop').classList.remove('show');U.$('menuButton').setAttribute('aria-expanded','false');};
UI.toggleDrawer=function(){U.$('appDrawer').classList.contains('open')?UI.closeDrawer():UI.openDrawer();};
UI.switchTab=function(tab){tab=tab==='entry'?'yard':tab;const btn=U.qsa('#mainNav [data-tab]').find(b=>b.dataset.tab===tab&&!b.hidden);if(!btn)return false;U.qsa('.tab-panel').forEach(p=>p.classList.remove('active'));U.qsa('#mainNav [data-tab]').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-current',b===btn?'page':'false');});const panel=U.$(`tab-${tab}`);if(panel)panel.classList.add('active');UI.closeDrawer();if(LX.app&&LX.app.renderTab)LX.app.renderTab(tab);return true;};
UI.updateHeader=function(){const st=LX.store.state,c=st.config,u=LX.store.currentUser();U.$('parkingName').textContent=c.nomeEstacionamento||'ESTACIONAMENTO';U.$('loginParkingName').textContent=c.nomeEstacionamento||'ESTACIONAMENTO';U.$('cashStatus').textContent=st.cashOpen?'CAIXA ABERTO':'CAIXA FECHADO';U.$('cashStatus').className=`status-pill ${st.cashOpen?'open':'closed'}`;const yardCount=U.$('yardCount');yardCount.textContent=`${st.vehicles.filter(v=>v.status==='ativo').length} NO PÁTIO`;yardCount.hidden=!!(u&&!LX.auth.can('yard.view',u));const logo=U.$('appLogo');
  // The operational header is customer-owned; only this slot follows config.logoApp.
  // Product intro, access screens, drawer and favicon always use fixed official assets.
  const selected=c.logoApp&&c.logoApp!==logo.dataset.failedLogo?c.logoApp:LX.OFFICIAL_LOGO;
  if(logo.getAttribute('src')!==selected)logo.setAttribute('src',selected);
  logo.hidden=false;
  logo.alt=c.logoApp&&selected===c.logoApp?'Logo do estacionamento':'LunarX Parking';
  logo.onerror=function(){
    if(this.getAttribute('src')!==LX.OFFICIAL_LOGO){
      this.dataset.failedLogo=this.getAttribute('src');
      this.setAttribute('src',LX.OFFICIAL_LOGO);
      this.alt='LunarX Parking';
    }else this.hidden=true; // Never leave a broken-image placeholder.
  };U.$('userBadge').textContent=u?u.nome:'';U.$('userBadge').title=u&&u.isOwner?'Administrador principal':'Usuário';};
UI.monthPicker=function(containerId,initial,onChange){const root=U.$(containerId);if(!root)return null;let key=initial||U.monthKey(new Date());const render=()=>{root.innerHTML=`<button type="button" class="icon-btn month-prev" aria-label="Mês anterior">‹</button><button type="button" class="month-label" aria-label="Mês selecionado">${U.monthLabel(key)}</button><button type="button" class="icon-btn month-next" aria-label="Próximo mês">›</button>`;root.querySelector('.month-prev').onclick=()=>shift(-1);root.querySelector('.month-next').onclick=()=>shift(1);root.querySelector('.month-label').onclick=()=>openGrid();};const shift=n=>{const [y,m]=key.split('-').map(Number),d=new Date(y,m-1+n,1);key=U.monthKey(d);render();if(onChange)onChange(key);};const openGrid=async()=>{const [y,m]=key.split('-').map(Number);const years=Array.from({length:9},(_,i)=>y-4+i);const html=`<form class="month-grid-form"><label>Ano<select id="monthGridYear">${years.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('')}</select></label><div class="month-grid">${Array.from({length:12},(_,i)=>`<button type="button" data-month="${i+1}" class="month-cell ${i+1===m?'selected':''}">${new Date(2020,i,1).toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase()}</button>`).join('')}</div></form>`;const value=await UI.formDialog({title:'Selecionar mês',html,submitLabel:'Usar mês',onReady:body=>{body.querySelectorAll('[data-month]').forEach(b=>b.onclick=()=>{body.querySelectorAll('[data-month]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');});},collect:body=>{const yy=Number(body.querySelector('#monthGridYear').value),mm=Number(body.querySelector('.month-cell.selected')?.dataset.month||m);return `${yy}-${String(mm).padStart(2,'0')}`;}});if(value){key=value;render();if(onChange)onChange(key);}};render();return{get:()=>key,set:v=>{key=v;render();}};};
})(window);
