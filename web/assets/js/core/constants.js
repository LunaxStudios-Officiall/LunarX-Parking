(function (global) {
  'use strict';
  const LX = global.LX = global.LX || {};

  LX.VERSION = '1.0.0';
  LX.SCHEMA_VERSION = 3;
  LX.OFFICIAL_LOGO = 'assets/branding/lunarx-parking-logo.png';

  LX.KEYS = Object.freeze({
    vehicles: 'lunarx_parking_modular_v1_veiculos',
    monthly: 'lunarx_parking_modular_v1_mensalistas',
    club: 'lunarx_parking_modular_v1_clube',
    movements: 'lunarx_parking_modular_v1_movimentacoes',
    adjustments: 'lunarx_parking_modular_v1_ajustes',
    vehicleDb: 'lunarx_parking_modular_v1_db_veiculos',
    serviceHistory: 'lunarx_parking_modular_v1_historico_lavagens',
    closures: 'lunarx_parking_modular_v1_historico_fechamentos',
    debts: 'lunarx_parking_modular_v1_pendencias',
    config: 'lunarx_parking_modular_v1_config',
    cashOpen: 'lunarx_parking_modular_v1_caixa_aberto',
    users: 'lunarx_parking_modular_v1_usuarios',
    logs: 'lunarx_parking_modular_v1_log_acoes',
    session: 'lunarx_parking_modular_v1_sessao_atual',
    lastBackup: 'lunarx_parking_modular_v1_ultimo_backup',
    clubPlans: 'lunarx_parking_modular_v1_planos_clube',
    meta: 'lunarx_parking_modular_v1_meta_v2'
  });

  LX.RESERVED_PENDING = 'PENDENTE';

  LX.PERMISSION_DEFS = Object.freeze([
    ['entry.use','Entrada'],['yard.view','Ver pátio'],['yard.edit','Editar veículos'],['checkout.finalize','Finalizar saídas'],
    ['monthly.view','Ver mensalistas'],['monthly.manage','Gerenciar mensalistas'],['monthly.pay','Receber mensalidades'],
    ['club.view','Ver clube'],['club.manage','Gerenciar membros'],['club.pay','Receber clube'],['club.plans','Gerenciar planos do clube'],
    ['reprints.view','Ver e reimprimir comprovantes'],['history.view','Ver histórico de serviços'],['history.closed_cash','Ver caixas fechados'],['history.delete','Excluir registros históricos'],
    ['dashboard.view','Ver dashboard'],['reports.view','Ver relatórios'],['reports.print','Imprimir relatórios'],
    ['cash.view','Ver caixa'],['cash.open','Abrir caixa'],['cash.close','Fechar caixa'],['cash.sangria','Registrar sangrias'],['cash.observations','Gerenciar observações do caixa'],
    ['settings.view','Ver configurações'],['settings.personalization','Alterar personalização'],['settings.pricing','Alterar preços'],['settings.services','Gerenciar serviços'],
    ['backup.manage','Gerenciar backup/restauração'],['users.manage','Gerenciar usuários'],['logs.view','Ver auditoria']
  ].map(([key,label])=>({key,label})));
  LX.ALL_PERMISSIONS = Object.freeze(LX.PERMISSION_DEFS.map(x=>x.key));
  LX.LEGACY_ROLE_PERMISSIONS = Object.freeze({
    'ADMINISTRADOR': LX.ALL_PERMISSIONS.slice(),
    'GERENTE': LX.ALL_PERMISSIONS.filter(p=>!['backup.manage'].includes(p)),
    'CAIXA': ['entry.use','yard.view','yard.edit','checkout.finalize','cash.view','cash.open','cash.close','cash.sangria','cash.observations','monthly.view','monthly.pay','club.view','club.pay','reprints.view'],
    'FUNCIONÁRIO': ['entry.use','yard.view']
  });

  LX.DEFAULT_CONFIG = Object.freeze({
    nomeEstacionamento: 'ESTACIONAMENTO',
    tema: 'DARK',
    logoApp: '',
    reciboInformacoes: '',
    reciboSubtitulo: '',
    endereco: '',
    contato: '',
    tolerancia: 15,
    billingMode: 'INTERVAL',
    billingIntervalMinutes: 60,
    billingIntervalPrice: 6,
    billingPercent: 10,
    billingPercentBase: 60,
    dailyRate: 30,
    autoDailyCapEnabled: false,
    paymentMethods: [
      {id:'pay_cash',name:'Dinheiro'},
      {id:'pay_pix',name:'Pix'},
      {id:'pay_card',name:'Cartão'},
      {id:'pay_check',name:'Cheque'}
    ],
    specialDiscountRules: [],
    spotMode: 'REUSE',
    telaCheiaAuto: false,
    servicos: [
      {id:'svc_lavagem_simples', nome:'Lavagem simples', valor:30, horasGratis:0},
      {id:'svc_ducha_rapida', nome:'Ducha rápida', valor:20, horasGratis:1}
    ],
    backup: {enabled:false, scheduleType:'DAILY', time:'18:00', weekday:0, monthDay:1, annualMonth:1, annualDay:1, onCashClose:false},
    nomesAbas: {}
  });
})(window);
