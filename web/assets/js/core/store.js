(function(global){
'use strict';
const LX=global.LX,U=LX.utils,S=LX.storage;

const store=LX.store={
  state:null,
  listeners:[],
  ensureArray:v=>Array.isArray(v)?v:[],

  load(){
    const storedConfig=S.read(LX.KEYS.config,{})||{};
    const config=this.normalizeConfig(storedConfig);
    const metaRaw=S.read(LX.KEYS.meta,{})||{};
    this.state={
      vehicles:this.normalizeVehicles(S.read(LX.KEYS.vehicles,[])),
      monthly:this.normalizeMonthly(S.read(LX.KEYS.monthly,[])),
      club:this.normalizeClub(S.read(LX.KEYS.club,[])),
      clubPlans:this.normalizeClubPlans(S.read(LX.KEYS.clubPlans,[]),config),
      movements:this.normalizeMovements(S.read(LX.KEYS.movements,[])),
      adjustments:this.normalizeAdjustments(S.read(LX.KEYS.adjustments,[])),
      vehicleDb:this.normalizeVehicleDb(S.read(LX.KEYS.vehicleDb,{})||{}),
      serviceHistory:this.normalizeServiceHistory(S.read(LX.KEYS.serviceHistory,[])),
      closures:this.normalizeClosures(S.read(LX.KEYS.closures,[])),
      debts:this.normalizeDebts(S.read(LX.KEYS.debts,[])),
      config,
      cashOpen:!!S.read(LX.KEYS.cashOpen,false),
      users:this.normalizeUsers(S.read(LX.KEYS.users,[])),
      logs:this.normalizeLogs(S.read(LX.KEYS.logs,[])),
      session:S.read(LX.KEYS.session,null),
      meta:Object.assign({schemaVersion:3,nextSpotCounter:1,lastLogRotation:null,lastAutoBackupAt:null,lastAutoBackupOccurrence:null,lastCashCloseBackupAt:null,pendingAutoBackup:null,migratedAt:null},metaRaw)
    };
    this.migrate();
    this.repairInvariants();
    this.save(false);
    return this.state;
  },

  normalizeConfig(raw){
    raw=raw||{};
    const c=Object.assign({},U.deepClone(LX.DEFAULT_CONFIG),raw);
    if(raw.valorHora!=null&&raw.billingIntervalPrice==null)c.billingIntervalPrice=U.number(raw.valorHora,6);
    if(raw.valorHora!=null&&raw.dailyRate==null)c.dailyRate=Math.max(0,U.number(raw.valorHora,6)*5);
    c.billingMode=['INTERVAL','PERCENT'].includes(U.toUpper(c.billingMode))?U.toUpper(c.billingMode):'INTERVAL';
    c.billingIntervalMinutes=U.clamp(parseInt(c.billingIntervalMinutes,10)||60,1,1440);
    c.billingIntervalPrice=Math.max(0,U.number(c.billingIntervalPrice,6));
    c.billingPercent=U.clamp(U.number(c.billingPercent,10),0,10000);
    c.billingPercentBase=Math.max(0,U.number(c.billingPercentBase,60));
    c.dailyRate=Math.max(0,U.number(c.dailyRate,30));
    c.autoDailyCapEnabled=!!c.autoDailyCapEnabled;
    c.tolerancia=Math.max(0,parseInt(c.tolerancia,10)||0);
    c.tema=U.toUpper(c.tema)==='LIGHT'||U.toUpper(c.tema)==='CLASSICO'?'LIGHT':'DARK';
    c.spotMode=['REUSE','CONSECUTIVE','MANUAL'].includes(U.toUpper(c.spotMode))?U.toUpper(c.spotMode):'REUSE';
    c.nomeEstacionamento=U.cleanText(c.nomeEstacionamento)||'ESTACIONAMENTO';
    c.logoApp=String(c.logoApp||'');
    c.reciboSubtitulo=String(c.reciboSubtitulo||'');
    c.endereco=String(c.endereco||'');
    c.contato=String(c.contato||'');
    const legacyReceipt=[c.reciboSubtitulo,c.endereco,c.contato].map(v=>String(v||'').trim()).filter(Boolean).join('\n');
    c.reciboInformacoes=String(c.reciboInformacoes||legacyReceipt||'').trim();
    c.servicos=this.ensureArray(c.servicos).map((s,i)=>({
      id:String(s.id||`svc_${i}_${U.normalizePlate(s.nome)||i}`),
      nome:U.capitalizeText(s.nome||`Serviço ${i+1}`),
      valor:Math.max(0,U.number(s.valor)),
      horasGratis:Math.max(0,U.number(s.horasGratis))
    }));
    if(!c.servicos.length)c.servicos=U.deepClone(LX.DEFAULT_CONFIG.servicos);

    const rawMethods=this.ensureArray(raw.paymentMethods).length?raw.paymentMethods:U.deepClone(LX.DEFAULT_CONFIG.paymentMethods);
    const seen=new Set();
    c.paymentMethods=rawMethods.map((m,i)=>{
      const name=U.cleanText(typeof m==='string'?m:m&&m.name);
      let id=String((m&&m.id)||`pay_${i}_${U.normalizePlate(name)||i}`);
      if(seen.has(id))id=`${id}_${i}`;
      seen.add(id);
      return{id,name};
    }).filter(m=>m.name&&U.toUpper(m.name)!==LX.RESERVED_PENDING);
    if(!c.paymentMethods.length)c.paymentMethods=U.deepClone(LX.DEFAULT_CONFIG.paymentMethods);

    c.specialDiscountRules=this.ensureArray(c.specialDiscountRules).map((r,i)=>this.normalizeSpecialDiscountRule(r,i)).filter(Boolean);

    const b=Object.assign({},U.deepClone(LX.DEFAULT_CONFIG.backup),c.backup||{});
    b.enabled=!!b.enabled;
    b.scheduleType=['DAILY','WEEKLY','MONTHLY','ANNUAL'].includes(U.toUpper(b.scheduleType))?U.toUpper(b.scheduleType):'DAILY';
    b.time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(b.time||''))?String(b.time):'18:00';
    b.weekday=U.clamp(parseInt(b.weekday,10)||0,0,6);
    b.monthDay=U.clamp(parseInt(b.monthDay,10)||1,1,31);
    b.annualMonth=U.clamp(parseInt(b.annualMonth,10)||1,1,12);
    b.annualDay=U.clamp(parseInt(b.annualDay,10)||1,1,31);
    b.onCashClose=!!b.onCashClose;
    c.backup=b;
    return c;
  },

  normalizeSpecialDiscountRule(r,i){
    if(!r||typeof r!=='object')return null;
    const target=U.toUpper(r.target||'PARKING');
    const appliesTo=['PARKING','SERVICES','BOTH'].includes(target)?target:'PARKING';
    const dayType=U.toUpper(r.dayType||'WEEKDAY');
    const discountType=U.toUpper(r.discountType||r.type||'FIXED')==='PERCENT'?'PERCENT':'FIXED';
    return{
      id:String(r.id||`special_${i}_${Date.now()}`),
      name:U.capitalizeText(r.name||r.nome||`Regra ${i+1}`),
      enabled:r.enabled!==false,
      dayType:dayType==='DATE'?'DATE':'WEEKDAY',
      weekday:U.clamp(parseInt(r.weekday,10)||0,0,6),
      date:/^\d{4}-\d{2}-\d{2}$/.test(String(r.date||''))?String(r.date):'',
      discountType,
      value:Math.max(0,U.number(r.value)),
      target:appliesTo,
      serviceIds:this.ensureArray(r.serviceIds).map(String),
      useSpecificTime:!!r.useSpecificTime,
      startTime:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(r.startTime||''))?String(r.startTime):'00:00',
      endTime:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(r.endTime||''))?String(r.endTime):'23:59'
    };
  },

  normalizeVehicles(list){
    return this.ensureArray(list).map((v,i)=>{
      let mode=U.toUpper(v.modoEntrada||'HORA');
      if(mode==='LAVAGEM')mode='SERVICOS';
      if(!['HORA','DIARIA','MENSALISTA','SERVICOS'].includes(mode))mode='HORA';
      const paymentName=U.cleanText(v.paymentMethodName||v.formaPgto||'');
      return{
        id:String(v.id!=null?v.id:U.id(`veh${i}`)),
        placa:U.normalizePlate(v.placa),
        tipo:U.toUpper(v.tipo||'CARRO'),
        modelo:U.capitalizeText(v.modelo||(v.modeloCor?String(v.modeloCor).split(' - ')[0]:'')),
        cor:U.capitalizeText(v.cor||(v.modeloCor&&String(v.modeloCor).includes(' - ')?String(v.modeloCor).split(' - ').slice(1).join(' - '):'')),
        modeloCor:String(v.modeloCor||''),
        vaga:v.vaga==null?'':Math.max(1,parseInt(v.vaga,10)||1),
        entrada:v.entrada||U.nowIso(),
        saida:v.saida||null,
        status:v.status==='finalizado'?'finalizado':'ativo',
        modoEntrada:mode,
        cobraEstacionamento:v.cobraEstacionamento!==false,
        servicosSolicitados:this.ensureArray(v.servicosSolicitados).map(s=>({id:String(s.id||''),nome:U.capitalizeText(s.nome),valor:Math.max(0,U.number(s.valor)),horasGratis:Math.max(0,U.number(s.horasGratis))})),
        horasGratis:Math.max(0,U.number(v.horasGratis)),
        valorPago:Math.max(0,U.number(v.valorPago)),
        formaPgto:paymentName,
        paymentMethodId:String(v.paymentMethodId||''),
        paymentMethodName:paymentName,
        clubeCpf:U.normalizeCpf(v.clubeCpf||''),
        clubePeriodoId:String(v.clubePeriodoId||''),
        descontoAplicado:Math.max(0,U.number(v.descontoAplicado)),
        specialDiscountRuleIds:this.ensureArray(v.specialDiscountRuleIds).map(String),
        registradoNoHistorico:!!v.registradoNoHistorico,
        isMensalistaAuto:!!v.isMensalistaAuto,
        pendingDebtIds:this.ensureArray(v.pendingDebtIds).map(String),
        priorDebtSettlement:Math.max(0,U.number(v.priorDebtSettlement))
      };
    }).filter(v=>v.placa);
  },

  normalizeMonthly(list){
    return this.ensureArray(list).map((m,i)=>({
      id:String(m.id||`monthly_${U.normalizePlate(m.placa)||i}`),
      placa:U.normalizePlate(m.placa),
      nome:U.capitalizeText(m.nome||''),
      modelo:U.capitalizeText(m.modelo||''),
      cor:U.capitalizeText(m.cor||''),
      diaVencimento:U.clamp(parseInt(m.diaVencimento||m.dia||10,10)||10,1,31),
      valor:Math.max(0,U.number(m.valor,300)),
      statusPgto:U.toUpper(m.statusPgto||m.status||'EM ABERTO'),
      dataUltimoPagamento:m.dataUltimoPagamento||null,
      coverageStart:m.coverageStart||null,
      coverageEnd:m.coverageEnd||m.proximoVencimento||null,
      historicoPagamentos:this.ensureArray(m.historicoPagamentos).map(h=>({
        id:String(h.id||U.id('mpay')),
        data:h.data||U.nowIso(),
        valor:Math.max(0,U.number(h.valor)),
        forma:U.cleanText(h.paymentMethodName||h.forma||h.metodo||'Dinheiro'),
        paymentMethodId:String(h.paymentMethodId||''),
        paymentMethodName:U.cleanText(h.paymentMethodName||h.forma||h.metodo||'Dinheiro'),
        months:Math.max(1,parseInt(h.months||h.meses||1,10)||1),
        periodStart:h.periodStart||null,
        periodEnd:h.periodEnd||null
      }))
    })).filter(m=>m.placa);
  },

  normalizeClubPlans(list,legacyCfg){
    let plans=this.ensureArray(list).map((p,i)=>({
      id:String(p.id||`plan_${i}`),
      nome:U.capitalizeText(p.nome||`Plano ${i+1}`),
      ativo:p.ativo!==false,
      frequencia:U.toUpper(p.frequencia)==='WEEKLY'?'WEEKLY':'MONTHLY',
      preco:Math.max(0,U.number(p.preco,20)),
      parkingPerIntervalDiscount:Math.max(0,U.number(p.parkingPerIntervalDiscount)),
      parkingFixedDiscount:Math.max(0,U.number(p.parkingFixedDiscount)),
      parkingPercentDiscount:U.clamp(U.number(p.parkingPercentDiscount),0,100),
      dailyDiscountPercent:U.clamp(U.number(p.dailyDiscountPercent),0,100),
      globalServiceDiscount:this.normalizeGlobalServiceDiscount(p.globalServiceDiscount),
      serviceDiscounts:this.ensureArray(p.serviceDiscounts).map(d=>({serviceId:String(d.serviceId||''),type:U.toUpper(d.type)==='PERCENT'?'PERCENT':'FIXED',value:Math.max(0,U.number(d.value))})),
      freeServices:this.ensureArray(p.freeServices).map(f=>({serviceId:String(f.serviceId||''),qty:Math.max(0,parseInt(f.qty,10)||0)})).filter(f=>f.qty>0)
    }));
    if(!plans.length){
      const services=this.ensureArray(legacyCfg&&legacyCfg.servicos),keyword=U.toUpper(legacyCfg&&legacyCfg.palavraGratuidade||'DUCHA RÁPIDA'),first=keyword.split(' ')[0],serviceDiscount=Math.max(0,U.number(legacyCfg&&legacyCfg.descPromoServico));
      const qualifies=s=>{const n=U.toUpper(s.nome);return n===keyword||!!(first&&n.includes(first));};
      plans=[{id:'plan_classico',nome:'Clube clássico',ativo:true,frequencia:'MONTHLY',preco:20,parkingPerIntervalDiscount:Math.max(0,U.number(legacyCfg&&legacyCfg.descPromoHora)),parkingFixedDiscount:0,parkingPercentDiscount:0,dailyDiscountPercent:U.clamp(U.number(legacyCfg&&legacyCfg.descPromoDiaria),0,100),globalServiceDiscount:{enabled:false,type:'PERCENT',value:0,allServices:true,serviceIds:[]},serviceDiscounts:serviceDiscount>0?services.filter(s=>!qualifies(s)).map(s=>({serviceId:String(s.id||''),type:'FIXED',value:serviceDiscount})):[],freeServices:services.filter(qualifies).slice(0,1).map(s=>({serviceId:String(s.id||''),qty:1}))}];
    }
    return plans;
  },

  normalizeGlobalServiceDiscount(g){
    g=g||{};
    return{
      enabled:!!g.enabled,
      type:U.toUpper(g.type)==='FIXED'?'FIXED':'PERCENT',
      value:Math.max(0,U.number(g.value)),
      allServices:g.allServices!==false,
      serviceIds:this.ensureArray(g.serviceIds).map(String)
    };
  },

  normalizeClub(list){
    return this.ensureArray(list).map((m,i)=>({
      id:String(m.id||m.ticket||m.cpf||`club_${i}`),
      ticket:String(m.ticket||m.cpf||`club_${i}`),
      nome:U.capitalizeText(m.nome||''),
      cpf:U.normalizeCpf(m.cpf||m.ticket||''),
      telefone:U.normalizePhone(m.telefone||''),
      indicadoPor:U.capitalizeText(m.indicadoPor||''),
      diaVencimento:U.clamp(parseInt(m.diaVencimento,10)||10,1,31),
      legacyPlanPrice:m.planId?null:(m.valor==null?null:Math.max(0,U.number(m.valor))),
      planId:String(m.planId||'plan_classico'),
      status:U.toUpper(m.status||'EM ABERTO'),
      dataCadastro:m.dataCadastro||U.nowIso(),
      dataUltimoPagamento:m.dataUltimoPagamento||null,
      currentPeriod:m.currentPeriod&&m.currentPeriod.id?{
        id:String(m.currentPeriod.id),start:m.currentPeriod.start,end:m.currentPeriod.end,paidAt:m.currentPeriod.paidAt||m.dataUltimoPagamento,planSnapshot:m.currentPeriod.planSnapshot||null,periodCount:Math.max(1,parseInt(m.currentPeriod.periodCount||1,10)||1)
      }:null,
      paymentHistory:this.ensureArray(m.paymentHistory).map(h=>Object.assign({},h,{
        id:String(h.id||U.id('cpay')),
        data:h.data||U.nowIso(),
        valor:Math.max(0,U.number(h.valor)),
        forma:U.cleanText(h.paymentMethodName||h.forma||h.metodo||'Dinheiro'),
        paymentMethodId:String(h.paymentMethodId||''),
        paymentMethodName:U.cleanText(h.paymentMethodName||h.forma||h.metodo||'Dinheiro'),
        periodCount:Math.max(1,parseInt(h.periodCount||h.months||1,10)||1)
      })),
      benefitUsage:this.ensureArray(m.benefitUsage).map(u=>({id:String(u.id||U.id('usage')),periodId:String(u.periodId||''),serviceId:String(u.serviceId||''),serviceName:U.capitalizeText(u.serviceName||''),qty:Math.max(1,parseInt(u.qty,10)||1),date:u.date||U.nowIso(),vehiclePlate:U.normalizePlate(u.vehiclePlate||'')})),
      historicoDuchas:this.ensureArray(m.historicoDuchas)
    })).filter(m=>m.nome||m.cpf);
  },

  normalizeUsers(list){
    return this.ensureArray(list).filter(u=>!u.ehTesteModo).map((u,i)=>{
      const legacyRole=U.toUpper(u.nivel||'FUNCIONÁRIO').replace('FUNCIONARIO','FUNCIONÁRIO'),owner=!!(u.isOwner||u.ehPadrao);
      return{id:String(u.id||`usr_${i}_${Date.now()}`),nome:U.capitalizeText(u.nome||`Usuário ${i+1}`),status:U.toUpper(u.status)==='INATIVO'?'INATIVO':'ATIVO',isOwner:owner,ehPadrao:owner,dataCriacao:u.dataCriacao||U.nowIso(),permissions:owner?LX.ALL_PERMISSIONS.slice():this.ensureArray(u.permissions).length?this.ensureArray(u.permissions).filter(p=>LX.ALL_PERMISSIONS.includes(p)):(LX.LEGACY_ROLE_PERMISSIONS[legacyRole]||[]).slice(),passwordHash:String(u.passwordHash||''),salt:String(u.salt||''),securityQuestion:U.normalizeQuestion(u.securityQuestion||''),securityAnswerHash:String(u.securityAnswerHash||''),securitySalt:String(u.securitySalt||''),credentialVersion:u.credentialVersion||((u.passwordHash&&String(u.passwordHash).startsWith('pbkdf2$'))?'pbkdf2':'legacy'),legacyRole:owner?'ADMINISTRADOR':''};
    });
  },

  normalizeMovements(list){
    return this.ensureArray(list).map(m=>{
      const name=U.cleanText(m.paymentMethodName||m.metodo||'Dinheiro');
      return Object.assign({},m,{id:String(m.id||U.id('mov')),tipo:U.toUpper(m.tipo||'SAIDA'),valor:Math.max(0,U.number(m.valor)),metodo:name,paymentMethodId:String(m.paymentMethodId||''),paymentMethodName:name,data:m.data||U.nowIso(),motivo:U.capitalizeText(m.motivo||'')});
    });
  },

  normalizeAdjustments(list){return this.ensureArray(list).map(a=>({id:String(a.id||U.id('obs')),data:a.data||U.nowIso(),texto:U.capitalizeText(a.texto||a.text||''),autor:U.capitalizeText(a.autor||'')}));},

  normalizeVehicleDb(db){
    const out={};
    Object.keys(db||{}).forEach(k=>{const p=U.normalizePlate(k);if(p)out[p]={modelo:U.capitalizeText(db[k]&&db[k].modelo),cor:U.capitalizeText(db[k]&&db[k].cor),clubCpf:U.normalizeCpf(db[k]&&db[k].clubCpf||'')};});
    return out;
  },

  normalizeServiceHistory(list){
    return this.ensureArray(list).map(r=>Object.assign({},r,{id:String(r.id||U.id('svcHist')),data:r.data||r.saida||U.nowIso(),placa:U.normalizePlate(r.placa||''),nome:U.capitalizeText(r.nome||'Serviço'),serviceId:String(r.serviceId||''),valor:Math.max(0,U.number(r.valor)),valorCobrado:r.valorCobrado==null?Math.max(0,U.number(r.valor)):Math.max(0,U.number(r.valorCobrado)),paymentMethodId:String(r.paymentMethodId||''),paymentMethodName:U.cleanText(r.paymentMethodName||r.paymentMethod||'')}));
  },

  normalizeClosures(list){
    return this.ensureArray(list).map(c=>{
      const out=Object.assign({},c);
      if(!out.servicos&&out.lavagens)out.servicos=out.lavagens;
      out.totaisPorMetodo=out.totaisPorMetodo||null;
      out.pendingReceivables=Math.max(0,U.number(out.pendingReceivables));
      out.pendingCount=Math.max(0,parseInt(out.pendingCount,10)||0);
      return out;
    });
  },

  normalizeDebts(list){
    return this.ensureArray(list).map((d,i)=>{
      const plate=U.normalizePlate(d.plate||d.placa||'');
      const originExitAt=d.originExitAt||d.saida||d.createdAt||U.nowIso();
      const amount=Math.max(0,U.number(d.amount||d.valor));
      const rawRemaining=Math.max(0,U.number(d.remaining==null?amount:d.remaining));
      const paid=U.toUpper(d.status)==='PAID'||rawRemaining<=0;
      const remaining=paid?0:rawRemaining;
      const legacyId=`debt_legacy_${i}_${plate||'unknown'}_${String(originExitAt).replace(/[^0-9A-Za-z]/g,'').slice(0,24)}`;
      return{
        id:String(d.id||legacyId),
        plate,
        vehicleId:String(d.vehicleId||''),
        originExitAt,
        createdAt:d.createdAt||originExitAt,
        amount,
        remaining,
        status:paid?'PAID':'OPEN',
        source:String(d.source||'PARKING_EXIT'),
        userId:String(d.userId||''),
        userName:U.capitalizeText(d.userName||d.usuario||'Sistema'),
        vehicle:d.vehicle&&typeof d.vehicle==='object'?U.deepClone(d.vehicle):null,
        payments:this.ensureArray(d.payments).map(p=>({id:String(p.id||U.id('debtpay')),date:p.date||U.nowIso(),amount:Math.max(0,U.number(p.amount)),paymentMethodId:String(p.paymentMethodId||''),paymentMethodName:U.cleanText(p.paymentMethodName||p.method||''),userId:String(p.userId||''),userName:U.capitalizeText(p.userName||'')}))
      };
    }).filter(d=>d.plate&&d.amount>0);
  },

  debtSignature(record){
    const plate=U.normalizePlate(record.plate||record.placa||record.vehicle?.placa||'');
    const exitAt=record.originExitAt||record.saida||record.createdAt||record.vehicle?.saida||'';
    const vehicleId=String(record.vehicleId||record.id||'');
    const amount=U.number(record.amount==null?(record.valorPago==null?record.valor:record.valorPago):record.amount).toFixed(2);
    return vehicleId?`vehicle:${vehicleId}|exit:${exitAt}`:`plate:${plate}|exit:${exitAt}|amount:${amount}`;
  },

  normalizeLogs(list){
    return this.ensureArray(list).map(l=>({id:String(l.id||U.id('log')),timestamp:l.timestamp||l.data||U.nowIso(),userId:String(l.userId||''),userName:U.capitalizeText(l.userName||l.usuario||'Sistema'),module:U.capitalizeText(l.module||'Geral'),action:U.toUpper(l.action||l.acao||'AÇÃO'),entityType:String(l.entityType||''),entityId:String(l.entityId||''),amount:l.amount==null?null:U.number(l.amount),paymentMethod:U.cleanText(l.paymentMethod||''),previous:l.previous==null?null:l.previous,next:l.next==null?null:l.next,details:String(l.details||l.detalhes||''),result:String(l.result||'SUCCESS')}));
  },

  migrate(){
    const st=this.state;
    if(!st.meta.migratedAt)st.meta.migratedAt=U.nowIso();
    const base=st.clubPlans[0];
    const snapshotPlan=p=>p?{id:p.id,nome:p.nome,ativo:true,frequencia:p.frequencia,preco:p.preco,parkingPerIntervalDiscount:p.parkingPerIntervalDiscount||0,parkingFixedDiscount:p.parkingFixedDiscount,parkingPercentDiscount:p.parkingPercentDiscount,dailyDiscountPercent:p.dailyDiscountPercent,globalServiceDiscount:U.deepClone(p.globalServiceDiscount||{enabled:false,type:'PERCENT',value:0,allServices:true,serviceIds:[]}),serviceDiscounts:U.deepClone(p.serviceDiscounts||[]),freeServices:U.deepClone(p.freeServices||[])}:null;

    st.club.forEach(m=>{
      if(m.legacyPlanPrice!=null&&base&&Math.abs(U.number(m.legacyPlanPrice)-U.number(base.preco))>.001){
        const cents=Math.round(U.number(m.legacyPlanPrice)*100),id=`plan_migrated_${cents}`;
        let migrated=st.clubPlans.find(p=>p.id===id);
        if(!migrated){migrated=Object.assign({},U.deepClone(base),{id,nome:`Plano migrado ${U.money(m.legacyPlanPrice)}`,preco:U.number(m.legacyPlanPrice)});st.clubPlans.push(migrated);}
        m.planId=id;
      }
      delete m.legacyPlanPrice;
      if(!st.clubPlans.some(p=>p.id===m.planId)&&base)m.planId=base.id;
      const p=st.clubPlans.find(x=>x.id===m.planId)||base;
      if(!p)return;
      if(!m.currentPeriod&&m.dataUltimoPagamento){
        const start=U.safeDate(m.dataUltimoPagamento)||new Date(),end=p.frequencia==='WEEKLY'?U.addDays(start,7):U.addMonths(start,1);
        m.currentPeriod={id:`legacy_${m.id}_${U.monthKey(start)}`,start:start.toISOString(),end:end.toISOString(),paidAt:start.toISOString(),periodCount:1,planSnapshot:snapshotPlan(p)};
      }else if(m.currentPeriod&&!m.currentPeriod.planSnapshot)m.currentPeriod.planSnapshot=snapshotPlan(p);
      if(m.currentPeriod&&m.currentPeriod.planSnapshot&&(m.benefitUsage||[]).length===0&&(m.historicoDuchas||[]).length){
        const now=new Date(),legacyMonth=`${now.getMonth()+1}/${now.getFullYear()}`,rule=(m.currentPeriod.planSnapshot.freeServices||[])[0];
        if(rule&&m.historicoDuchas.includes(legacyMonth))m.benefitUsage.push({id:U.id('usage'),periodId:m.currentPeriod.id,serviceId:rule.serviceId,serviceName:'Serviço gratuito migrado',qty:1,date:m.currentPeriod.paidAt||U.nowIso(),vehiclePlate:''});
      }
    });

    st.monthly.forEach(m=>{
      if(!m.coverageEnd&&m.dataUltimoPagamento){
        const start=U.safeDate(m.dataUltimoPagamento);
        if(start){m.coverageStart=start.toISOString();m.coverageEnd=U.addMonths(start,1).toISOString();}
      }
    });

    const existing=new Set(st.debts.map(d=>this.debtSignature(d)));
    const candidates=[...st.vehicles,...st.closures.flatMap(c=>this.ensureArray(c.veiculos))];
    candidates.forEach(v=>{
      const name=U.toUpper(v.paymentMethodName||v.formaPgto||'');
      const signature=this.debtSignature({vehicleId:v.id,placa:v.placa,originExitAt:v.saida,amount:v.valorPago});
      if(v.status==='finalizado'&&name===LX.RESERVED_PENDING&&U.number(v.valorPago)>0&&!existing.has(signature)){
        const d={id:U.id('debt'),plate:U.normalizePlate(v.placa),vehicleId:String(v.id||''),originExitAt:v.saida||U.nowIso(),createdAt:v.saida||U.nowIso(),amount:U.number(v.valorPago),remaining:U.number(v.valorPago),status:'OPEN',source:'PARKING_EXIT_MIGRATED',userId:'',userName:'Sistema',vehicle:{placa:v.placa,modelo:v.modelo,cor:v.cor,entrada:v.entrada,saida:v.saida},payments:[]};
        st.debts.push(d);existing.add(signature);
        if(v&&typeof v==='object')v.pendingDebtIds=Array.from(new Set([...(this.ensureArray(v.pendingDebtIds)),d.id]));
      }
    });

    st.meta.schemaVersion=3;
  },

  repairInvariants(){
    const st=this.state;
    let owner=st.users.find(u=>u.isOwner)||st.users.find(u=>u.legacyRole==='ADMINISTRADOR')||st.users[0]||null;
    if(owner){st.users.forEach(u=>{const isOwner=u.id===owner.id;u.isOwner=u.ehPadrao=isOwner;if(isOwner){u.status='ATIVO';u.permissions=LX.ALL_PERMISSIONS.slice();}});}
    const used=new Set();
    st.vehicles.filter(v=>v.status==='ativo').forEach(v=>{let n=Math.max(1,parseInt(v.vaga,10)||1);while(used.has(n))n++;v.vaga=n;used.add(n);});
    const max=[...used].reduce((a,b)=>Math.max(a,b),0);
    st.meta.nextSpotCounter=Math.max(max+1,parseInt(st.meta.nextSpotCounter,10)||1);
    this.refreshStatuses();
  },

  refreshStatuses(){
    const now=Date.now();
    this.state.monthly.forEach(m=>{const end=U.safeDate(m.coverageEnd);m.statusPgto=end&&end.getTime()>now?'PAGO':'EM ABERTO';});
    this.state.club.forEach(m=>{const explicit=U.toUpper(m.status);if(['CANCELADO','INATIVO'].includes(explicit))return;const p=m.currentPeriod,start=p&&U.safeDate(p.start),end=p&&U.safeDate(p.end),active=!!(start&&end&&now>=start.getTime()&&now<end.getTime());m.status=active?'ATIVO':'EM ABERTO';});
  },

  activePaymentMethods(){return this.ensureArray(this.state?.config?.paymentMethods).map((m,i)=>({id:String(m.id),name:U.cleanText(m.name),order:i})).filter(m=>m.name);},
  paymentMethodById(id){return this.activePaymentMethods().find(m=>m.id===String(id||''))||null;},
  matchPaymentMethodByName(name){const n=U.toUpper(name);return this.activePaymentMethods().find(m=>U.toUpper(m.name)===n)||null;},
  paymentSnapshot(selection){
    if(!selection)return null;
    if(typeof selection==='object'&&selection.reserved==='PENDING')return{id:'',name:LX.RESERVED_PENDING,reserved:'PENDING'};
    if(typeof selection==='object'){const found=this.paymentMethodById(selection.id);return found?{id:found.id,name:found.name}:{id:String(selection.id||''),name:U.cleanText(selection.name)};}
    if(U.toUpper(selection)===LX.RESERVED_PENDING)return{id:'',name:LX.RESERVED_PENDING,reserved:'PENDING'};
    const found=this.paymentMethodById(selection)||this.matchPaymentMethodByName(selection);
    return found?{id:found.id,name:found.name}:{id:'',name:U.cleanText(selection)};
  },
  paymentName(record){return U.cleanText(record&&record.paymentMethodName||record&&record.formaPgto||record&&record.metodo||'');},

  openDebtsForPlate(plate){const p=U.normalizePlate(plate);return this.state.debts.filter(d=>d.plate===p&&d.status==='OPEN'&&U.number(d.remaining)>0);},
  openDebtTotal(plate){return this.openDebtsForPlate(plate).reduce((s,d)=>s+U.number(d.remaining),0);},

  save(emit){
    const st=this.state;if(!st)return false;
    const pairs=[[LX.KEYS.vehicles,st.vehicles],[LX.KEYS.monthly,st.monthly],[LX.KEYS.club,st.club],[LX.KEYS.clubPlans,st.clubPlans],[LX.KEYS.movements,st.movements],[LX.KEYS.adjustments,st.adjustments],[LX.KEYS.vehicleDb,st.vehicleDb],[LX.KEYS.serviceHistory,st.serviceHistory],[LX.KEYS.closures,st.closures],[LX.KEYS.debts,st.debts],[LX.KEYS.config,st.config],[LX.KEYS.cashOpen,st.cashOpen],[LX.KEYS.users,st.users],[LX.KEYS.logs,st.logs],[LX.KEYS.session,st.session],[LX.KEYS.meta,st.meta]];
    const ok=pairs.every(([k,v])=>S.write(k,v));if(emit!==false)this.emit();return ok;
  },

  log(action,details){
    const opts=(details&&typeof details==='object'&&!Array.isArray(details))?details:{details:String(details||'')};
    const u=this.currentUser();
    this.state.logs.unshift({id:U.id('log'),timestamp:U.nowIso(),userId:String(opts.userId||(u&&u.id)||''),userName:U.capitalizeText(opts.userName||(u&&u.nome)||'Sistema'),module:U.capitalizeText(opts.module||'Geral'),action:U.toUpper(action),entityType:String(opts.entityType||''),entityId:String(opts.entityId||''),amount:opts.amount==null?null:U.number(opts.amount),paymentMethod:U.cleanText(opts.paymentMethod||''),previous:opts.previous==null?null:opts.previous,next:opts.next==null?null:opts.next,details:String(opts.details||''),result:String(opts.result||'SUCCESS')});
    if(this.state.logs.length>5000)this.state.logs.length=5000;
  },

  currentUser(){const s=this.state&&this.state.session;return s?this.state.users.find(u=>u.id===s.id&&u.status==='ATIVO')||null:null;},
  subscribe(fn){this.listeners.push(fn);},
  emit(){this.listeners.forEach(fn=>{try{fn(this.state);}catch(e){console.error(e);}});},
  snapshot(){return U.deepClone(this.state);}
};
})(window);
