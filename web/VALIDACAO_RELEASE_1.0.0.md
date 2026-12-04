# Validação de release — LunarX Parking 1.0.0

Data UTC: 2026-11-05T02:36:26.103410+00:00

## Procedência e integridade

- Arquivo de entrada: `LunarX_Parking_V2_VISUAL_PATIO_BETA(2).zip`
- SHA-256 da entrada: `dfe55bbbc710652fd35d7fa5c483c4c0d65c6927c4e0c7d712b5d7f0a0a96bfa`
- CRC do ZIP original: PASS; 28 arquivos.
- Logo oficial já contida no projeto: `assets/branding/lunarx-parking-logo.png`.
- SHA-256 PNG: `de174ae6a12e8b2e7d77837938f28552238d2fb997b92cd63fd882b766e78244`. Dimensões: 1254 × 1254, RGBA com transparência. Não houve alteração ou reprodução da arte. O mesmo hash corresponde à imagem mencionada no prompt; nenhum PNG oficial separado foi recebido nesta rodada.
- Arquivo de saída: `LunarX_Parking_1.0.0_IDENTIDADE_E_INTRO_ATUALIZADO.zip`. O SHA-256 da saída é apurado após o fechamento do ZIP e informado na entrega, pois não pode ser incluído dentro do próprio ZIP sem referência circular.

## Arquivos de aplicação alterados

- `README.md`
- `assets/css/components.css`
- `assets/css/responsive.css`
- `assets/js/app.js`
- `assets/js/core/constants.js`
- `assets/js/core/ui.js`
- `index.html`

- `VALIDACAO_RELEASE_1.0.0.md` e os arquivos `validation/` são novos e contêm esta validação e evidências.
- Arquivos funcionais preexistentes removidos: nenhum.
- Os treze módulos operacionais/financeiros/persistência comparados permanecem byte a byte idênticos.
- `VALIDATION.md` foi preservado sem alterações como relatório **histórico** da fase V2 Beta; seus resultados e limitações são relativos àquele candidato, não foram automaticamente promovidos a esta release.

## Alterações e critérios

1. Intro `#appIntro` existente aprimorada; logo oficial fixo, título LunarX Parking, crédito menor LunarX Studios, composição responsiva e transição total de aproximadamente 5,00 s em condições normais, incluindo 330 ms para saída (ajuste posterior solicitado pelo responsável).
2. Adicionado `LX.OFFICIAL_LOGO` para fallback exclusivo do cabeçalho operacional (`#appLogo`), sem vincular intro/login/drawer à configuração do estacionamento.
3. Alteração de `config.logoApp` substitui apenas o cabeçalho operacional; remoção retorna ao logo oficial. Uma imagem do cliente com falha tenta o asset oficial; se ambos falharem, oculta a imagem quebrada.
4. Introduzido encerramento seguro da intro no erro de inicialização e manejo único de temporizadores. O modo de movimento reduzido usa duração mínima.
5. O logotipo do cabeçalho permanece visível em resoluções móveis, sem duplicação no mesmo slot.
6. `LX.VERSION` e manifest passam a 1.0.0; `LX.SCHEMA_VERSION = 3`, `formatVersion:3`, `lunarx_parking_modular_v1_*` (incluindo `meta_v2`) mantidos. Registros históricos não são reetiquetados.

## Vistoria semântica de versões antigas

- `README.md`: referências a 2.0.0 / V2 Beta mantidas **somente como história**, contextualizadas no texto.
- `VALIDATION.md`: referência 2.0.0 e V2 Beta mantida por ser relatório histórico e imutável da revisão anterior.
- `assets/js/core/utils.js`: literais `LUNARX-PARKING-V2` e `LUNARX-PARKING-V1` preservados como sal de verificação de credenciais antigas; alterar quebraria compatibilidade de senha.
- `assets/css/tokens.css`: comentário `V2 internal beta` histórico sobre origem da paleta, sem significar versão corrente.
- `release-manifest.json`, `LX.VERSION` e código ativo de versão: **1.0.0**.

## Testes observados

- `node --check`: PASS em 16 arquivos JS existentes, inclusive os alterados.
- Parser CSS: PASS em 7 arquivos CSS; sem erros sintáticos do parser usado.
- Referências HTML locais: PASS em 28 links e scripts; 198 IDs únicos.
- CRC do ZIP original: PASS.
- Comparação de preservação: PASS para treze módulos de regras financeiras, armazenamento, autenticação, impressão e backups não editados.
- Chromium com conteúdo da aplicação incorporado à página e `localStorage` sintético isolado: **25/25 PASS**. Detalhes verificáveis em `validation/browser_checks_results.json`.
- Nesse teste de navegador: criação do primeiro administrador e login por formulários reais, intro e logos, resolução desktop/móvel, tema claro, alternância de logo, reabertura de dados persistidos via `store.load`, registro histórico de fechamento com `versao:2.0.0`, backup novo 1.0.0 / formato 3 e importação de backup sintético antigo pela interface `FileReader`/confirmação/restore. O pré-backup de proteção foi substituído por um observador no harness, não sendo comprovação de download real nessa etapa.
- Capturas: `01_intro_desktop.png` (intro visualmente estabilizada para registro), `02_first_setup_desktop.png`, `03_customer_logo_light_desktop.png` (logo sintética vermelha), `04_intro_mobile.png`, `05_mobile_dashboard.png`.

## Limitações / não testado

- **NOT_TESTED — abertura direta `index.html` por `file://`:** Chromium bloqueou a navegação com `net::ERR_BLOCKED_BY_ADMINISTRATOR`.
- **NOT_TESTED — navegador sobre HTTP local:** mesmo bloqueio de política. O teste de Chromium incorporado comprova renderização e execução dos módulos nesse ambiente simulado, mas **não substitui** abertura normal por caminho/URL.
- **NOT_TESTED — suíte financeira Node de 47 casos:** o ZIP de entrada não continha diretório `tests/` ou arquivo de suíte executável; resultados descritos no antigo `VALIDATION.md` são históricos e não foram repetidos aqui.
- **NOT_TESTED — fluxo completo de pagamento/fechamento de caixa, relatórios impressos por navegador físico e instalação Windows/Android:** os códigos de regras respectivas não foram modificados. O teste de backup e o carregamento de dados sintéticos passaram, mas não constituem testes completos de todas as regras financeiras.
- **NOT_TESTED — dispositivo físico e migração para Electron/Capacitor.** Nenhum EXE, APK ou instalador foi criado. Nenhuma cópia de dados do navegador foi movida para outro origin.

## Como abrir

Abra `index.html` em um navegador moderno com armazenamento local disponível. Mantenha a pasta do aplicativo em localização estável e exporte backups regularmente. Não é necessário internet, npm, servidor ou compilação. A disponibilidade do `localStorage` em `file://` pode variar conforme o navegador; a validação real em um computador do responsável ainda é necessária.

## Ajuste posterior — duração da intro de 5 segundos

A compilação anterior utilizava 4.670 ms até iniciar a saída, mais 330 ms até a remoção. Essa compilação é histórica e foi substituída pela correção a seguir. O ramo `prefers-reduced-motion: reduce` encerrava a intro em aproximadamente 350 ms, o que explicava o desaparecimento precoce em alguns dispositivos. Falhas de inicialização continuam encerrando a camada imediatamente para exibir a mensagem de erro. Não houve alteração nos módulos operacionais, identidade ou armazenamento. A evidência do teste Chromium anterior (25/25) descreve a revisão antes deste ajuste, não equivale a uma reexecução automática.

### Verificação efetiva do ajuste no Chromium

- Em Chromium headless com HTML, CSS, JavaScript e PNG incorporados e `localStorage` sintético: **PASS**. Medição por `performance.now()` e `MutationObserver`, usando o temporizador real `LX.app.startIntro()`.
- Início da saída: **4.671,6 ms**; remoção efetiva do elemento: **5.002,3 ms**; modo de movimento reduzido: **351,1 ms**.
- Nenhum erro JavaScript observado nesse teste.
- A navegação direta `file://` foi novamente tentada e bloqueada por `net::ERR_BLOCKED_BY_ADMINISTRATOR` no Chromium gerenciado; essa abertura permanece **NOT_TESTED**. Não se reexecutou a suíte funcional de 25 testes original.

## Correção solicitada — cinco segundos de exibição e retirada do botão de tela cheia

- O logotipo e os textos da intro permanecem **completamente apresentados por 5.000 ms**, com início da transição de saída **após** esse intervalo e remoção do overlay 330 ms depois (total aproximado de 5,33 s).
- A preferência `prefers-reduced-motion: reduce` **não reduz mais o tempo de exibição**: mantém os 5.000 ms de conteúdo estático e suprime a animação por CSS.
- A intro não perde tempo por transições CSS: é a função `App.startIntro` que inicia o temporizador; erros fatais de inicialização permanecem com exibição imediata de diagnóstico.
- Removido `#fullScreenBtn` do cabeçalho, seu listener JavaScript e a regra CSS de ocultação em telas pequenas. A propriedade persistida histórica `telaCheiaAuto` foi preservada por compatibilidade do schema.
- A URL do script `app.js` recebeu uma versão de recurso (`?v=1.0.0-intro-5s-corrigida`) para evitar que o navegador reutilize uma cópia antiga. Arquivos e dados de produto permanecem no esquema original.
- Evidência e limitações atualizadas em `validation/intro_5s_fix_test.json` quando presente. As 25 verificações de interface antigas são registros da revisão anterior, não prova dos novos tempos.

### Validação observada da correção

- Chromium real com montagem controlada da página de produção e recursos locais incorporados em memória: **23 de 23 verificações aprovadas**. A intro permaneceu visível aos 4,5 s, iniciou saída em 5.000,7 ms no modo normal e 5.000,4 ms com movimento reduzido, e foi removida em 5.330,9 ms e 5.330,7 ms, respectivamente.
- Primeiro administrador criado e login concluído; cabeçalho oficial, versão 1.0.0, schema 3, marca LunarX e navegação preservados. Botão e código de tela cheia ausentes. Nenhum erro JavaScript/console no cenário de teste.
- Foram verificadas exibição no desktop e em largura mobile (375 px), com capturas em `validation/06_intro_still_visible_after_4s.png` e `validation/07_intro_reduced_motion_mobile_after_4s.png`.
- Navegação direta `file://` bloqueada por política administrativa do Chromium nesta sessão: `net::ERR_BLOCKED_BY_ADMINISTRATOR`. **Não é um teste de funcionamento direto em máquina Windows real.** HTTP local e regressão financeira completa não foram executados nesta revisão.
- O ZIP original de entrada foi mantido sem alteração e usado como comparação de preservação.
