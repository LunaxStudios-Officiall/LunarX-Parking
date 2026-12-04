(function(global){
'use strict';
const LX=global.LX,U=LX.utils,P=LX.pricing={};

P.getPlan=function(member){
  if(!member)return null;
  if(member.currentPeriod&&member.currentPeriod.planSnapshot)return member.currentPeriod.planSnapshot;
  return LX.store.state.clubPlans.find(p=>p.id===member.planId&&p.ativo!==false)||null;
};

P.memberActive=function(member,at){
  if(!member||!member.currentPeriod||U.toUpper(member.status)==='CANCELADO'||U.toUpper(member.status)==='INATIVO')return false;
  const t=(at?new Date(at):new Date()).getTime(),a=new Date(member.currentPeriod.start).getTime(),b=new Date(member.currentPeriod.end).getTime();
  return Number.isFinite(a)&&Number.isFinite(b)&&t>=a&&t<b;
};

P.memberEligible=function(member,at){return P.memberActive(member,at);};

P.freeUsage=function(member,plan,serviceId){
  if(!member||!plan||!member.currentPeriod)return{allowance:0,used:0,remaining:0};
  const rule=(plan.freeServices||[]).find(x=>x.serviceId===serviceId),allowance=rule?Math.max(0,parseInt(rule.qty,10)||0):0;
  const used=(member.benefitUsage||[]).filter(x=>x.periodId===member.currentPeriod.id&&x.serviceId===serviceId).reduce((s,x)=>s+(parseInt(x.qty,10)||1),0);
  return{allowance,used,remaining:Math.max(0,allowance-used)};
};

P.localDateKey=function(date){
  const d=date instanceof Date?date:new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

P.ruleMatches=function(rule,at){
  if(!rule||rule.enabled===false)return false;
  const d=at instanceof Date?at:new Date(at||Date.now());
  if(rule.dayType==='DATE'){
    if(!rule.date||rule.date!==P.localDateKey(d))return false;
  }else if(Number(rule.weekday)!==d.getDay())return false;
  if(!rule.useSpecificTime)return true;
  const minutes=d.getHours()*60+d.getMinutes();
  const parse=t=>{const [h,m]=String(t||'00:00').split(':').map(Number);return (h||0)*60+(m||0);};
  const start=parse(rule.startTime),end=parse(rule.endTime);
  return start<=end?(minutes>=start&&minutes<=end):(minutes>=start||minutes<=end);
};

P.applySpecialDiscounts=function(parking,serviceBreakdown,at){
  let parkingCurrent=Math.max(0,U.number(parking));
  const breakdown=serviceBreakdown.map(x=>Object.assign({},x));
  const applications=[];
  let parkingDiscount=0,serviceDiscount=0;
  (LX.store.state.config.specialDiscountRules||[]).filter(r=>P.ruleMatches(r,at)).forEach(rule=>{
    let pDisc=0,sDisc=0;
    if(rule.target==='PARKING'||rule.target==='BOTH'){
      pDisc=rule.discountType==='PERCENT'?parkingCurrent*(U.number(rule.value)/100):U.number(rule.value);
      pDisc=Math.min(parkingCurrent,Math.max(0,pDisc));
      parkingCurrent-=pDisc;
      parkingDiscount+=pDisc;
    }
    if(rule.target==='SERVICES'||rule.target==='BOTH'){
      const selected=breakdown.filter(x=>(!rule.serviceIds||!rule.serviceIds.length)||rule.serviceIds.includes(x.serviceId));
      const selectedTotal=selected.reduce((s,x)=>s+Math.max(0,U.number(x.charged)),0);
      let targetDiscount=rule.discountType==='PERCENT'?selectedTotal*(U.number(rule.value)/100):U.number(rule.value);
      targetDiscount=Math.min(selectedTotal,Math.max(0,targetDiscount));
      let remaining=targetDiscount;
      selected.forEach((x,index)=>{
        if(remaining<=0)return;
        const available=Math.max(0,U.number(x.charged));
        let part;
        if(rule.discountType==='PERCENT')part=index===selected.length-1?remaining:Math.min(available,available*(U.number(rule.value)/100));
        else part=Math.min(available,remaining);
        part=Math.min(part,remaining);
        x.charged-=part;
        x.discount+=part;
        x.specialDiscount=(x.specialDiscount||0)+part;
        remaining-=part;
        sDisc+=part;
      });
      serviceDiscount+=sDisc;
    }
    const total=pDisc+sDisc;
    if(total>0)applications.push({ruleId:rule.id,name:rule.name,parkingDiscount:pDisc,serviceDiscount:sDisc,totalDiscount:total});
  });
  return{parking:parkingCurrent,serviceBreakdown:breakdown,parkingDiscount,serviceDiscount,applications};
};

P.calculate=function(vehicle,options){
  options=options||{};
  const cfg=LX.store.state.config,now=options.now?new Date(options.now):new Date(),start=U.safeDate(vehicle.entrada)||now;
  const elapsed=Math.max(0,now-start),services=U.deepClone(options.services||vehicle.servicosSolicitados||[]);
  const freeHours=Math.max(services.reduce((s,x)=>s+Math.max(0,U.number(x.horasGratis)),0),Math.max(0,U.number(vehicle.horasGratis)));
  const freeMinutes=freeHours*60,tolerance=Math.max(0,U.number(cfg.tolerancia)),chargeableMinutes=Math.max(0,Math.ceil(elapsed/60000)-freeMinutes-tolerance);
  const interval=Math.max(1,parseInt(cfg.billingIntervalMinutes,10)||60),intervalCount=chargeableMinutes>0?Math.ceil(chargeableMinutes/interval):0;
  const billingMode=cfg.billingMode==='PERCENT'?'PERCENT':'INTERVAL';
  const billingUnitPrice=billingMode==='PERCENT'?Math.max(0,U.number(cfg.billingPercentBase))*(Math.max(0,U.number(cfg.billingPercent))/100):Math.max(0,U.number(cfg.billingIntervalPrice));
  let parkingBase=0,mode=U.toUpper(vehicle.modoEntrada||'HORA'),autoDailyApplied=false;
  if(mode==='LAVAGEM')mode='SERVICOS';
  if(vehicle.cobraEstacionamento===false||mode==='MENSALISTA')parkingBase=0;
  else if(mode==='DIARIA')parkingBase=Math.max(0,U.number(cfg.dailyRate));
  else{
    parkingBase=intervalCount*billingUnitPrice;
    if(cfg.autoDailyCapEnabled&&U.number(cfg.dailyRate)>0&&parkingBase>=U.number(cfg.dailyRate)){
      parkingBase=U.number(cfg.dailyRate);
      autoDailyApplied=true;
    }
  }

  const member=options.member&&P.memberEligible(options.member,now)?options.member:null,plan=P.getPlan(member);
  let parkingDiscount=0;
  if(plan&&parkingBase>0){
    if(mode==='DIARIA'||autoDailyApplied)parkingDiscount=parkingBase*(U.number(plan.dailyDiscountPercent)/100);
    else{
      parkingDiscount=Math.min(parkingBase,intervalCount*U.number(plan.parkingPerIntervalDiscount));
      let after=Math.max(0,parkingBase-parkingDiscount);
      const fixed=Math.min(after,U.number(plan.parkingFixedDiscount));
      parkingDiscount+=fixed;
      after=Math.max(0,parkingBase-parkingDiscount);
      parkingDiscount+=after*(U.number(plan.parkingPercentDiscount)/100);
    }
  }
  parkingDiscount=Math.min(parkingBase,parkingDiscount);
  let parking=Math.max(0,parkingBase-parkingDiscount);

  let servicesBase=0,clubServiceDiscount=0;
  const benefitApplications=[],serviceBreakdown=[];
  services.forEach(s=>{
    const sid=String(s.id||'')||((LX.store.state.config.servicos.find(x=>x.nome===s.nome)||{}).id||s.nome);
    const original=Math.max(0,U.number(s.valor));
    let price=original,source='NONE';
    servicesBase+=original;
    if(plan&&member){
      const free=P.freeUsage(member,plan,sid);
      if(free.remaining>0){
        clubServiceDiscount+=price;
        benefitApplications.push({type:'FREE_SERVICE',serviceId:sid,serviceName:s.nome,qty:1,periodId:member.currentPeriod.id,value:price});
        source='FREE';price=0;
      }else{
        const specific=(plan.serviceDiscounts||[]).find(x=>x.serviceId===sid);
        if(specific){
          const discount=specific.type==='PERCENT'?price*(U.number(specific.value)/100):U.number(specific.value);
          const applied=Math.min(price,Math.max(0,discount));
          price-=applied;clubServiceDiscount+=applied;source='SPECIFIC';
          benefitApplications.push({type:'SERVICE_DISCOUNT',source:'SPECIFIC',serviceId:sid,serviceName:s.nome,value:applied});
        }else{
          const g=plan.globalServiceDiscount||{};
          const applies=g.enabled&&(g.allServices||(g.serviceIds||[]).includes(sid));
          if(applies){
            const discount=g.type==='PERCENT'?price*(U.number(g.value)/100):U.number(g.value);
            const applied=Math.min(price,Math.max(0,discount));
            price-=applied;clubServiceDiscount+=applied;source='GLOBAL';
            benefitApplications.push({type:'SERVICE_DISCOUNT',source:'GLOBAL',serviceId:sid,serviceName:s.nome,value:applied});
          }
        }
      }
    }
    serviceBreakdown.push({serviceId:sid,serviceName:s.nome,base:original,charged:price,discount:original-price,clubDiscount:original-price,specialDiscount:0,clubRuleSource:source});
  });

  const special=P.applySpecialDiscounts(parking,serviceBreakdown,now);
  parking=special.parking;
  const finalBreakdown=special.serviceBreakdown;
  const servicesTotal=finalBreakdown.reduce((s,x)=>s+Math.max(0,U.number(x.charged)),0);
  const specialDiscount=special.parkingDiscount+special.serviceDiscount;
  const total=Math.max(0,parking+servicesTotal);

  return{
    mode,elapsedMinutes:Math.floor(elapsed/60000),freeMinutes,toleranceMinutes:tolerance,chargeableMinutes,
    billingMode,intervalMinutes:interval,intervalCount,billingUnitPrice,
    parkingBase,parking,parkingDiscount,autoDailyApplied,
    servicesBase,servicesTotal,serviceDiscount:clubServiceDiscount,
    specialDiscount,specialParkingDiscount:special.parkingDiscount,specialServiceDiscount:special.serviceDiscount,
    total,services,memberId:member?member.id:null,planId:plan?plan.id:null,
    benefitApplications,serviceBreakdown:finalBreakdown,specialRuleApplications:special.applications
  };
};
})(window);
