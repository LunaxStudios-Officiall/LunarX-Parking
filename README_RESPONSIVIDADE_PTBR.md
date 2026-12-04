# LunarX Parking 1.0.0 — correção de responsividade e impressora

Fonte de origem: ZIP anexado pelo proprietário, SHA-256 `27cc553c43f7b776bb3179c0e15adb0466f28d2404c0a164437f0cbff5eef271`.

A largura dos diálogos agora pertence ao elemento `<dialog>`. O cartão acompanha essa largura; o seletor de impressora tem corpo com rolagem vertical e título/ações fixos. Configurações mostra nome amigável uma vez e fila apenas quando diferente. O Pátio empilha em até 1100 px; campos e ações podem encolher e quebrar linha. As tabelas mantêm colunas legíveis em regiões com rolagem acessíveis por teclado. O mínimo nativo é 640×480; conteúdo vertical continua rolável. F11 e os controles nativos não foram alterados.

## Compilar Windows

Use Node.js 24 e npm. `npm ci`, `npm run manifest`, `npm test`, `npm run build:win -- --publish never`.

O resultado é `dist/LunarX-Parking-Setup-1.0.0.exe`, instalador NSIS completo, offline e x64. A versão continua 1.0.0; autor LunarX Studios; appId `com.lunarxparking.lx`. O roteiro `nsis-custom/installer.nsi` permanece o mesmo. Sem certificado Authenticode. Não altere a origem `lunarx://app`, o nome do aplicativo ou o caminho userData ao atualizar.

## Reproduzir testes

As dependências de teste estão fixadas no package-lock. O Chromium deve estar instalado. Defina `CHROMIUM_PATH` quando não estiver em `/usr/bin/chromium`. Para Electron use a instalação de desenvolvimento normal ou defina `ELECTRON_PATH`. Em Linux os testes usam modo headless; `--no-sandbox` existe somente no comando de teste nesse host, não nas configurações de produção.

- `npm test`: impressão, preferência, segurança/identidade e manifesto.
- `npm run test:ui`: fluxos do seletor em Chromium com ponte desktop simulada.
- `npm run test:responsive`: matriz de telas/temas, diálogos, redimensionamento aberto, foco, aproximação de DPI e controle negativo.
- `npm run test:flows`: entrada → saída → pagamento, roteamento de comprovante/PDF, tabelas preenchidas e formulários Clube/Mensalistas.
- `npm run test:access`: acesso inicial/login, navegação, confirmação de backup e seletor de mês.
- `npm run test:electron`: PDF real e reinício com armazenamento descartável.
- `npm run test:responsive:electron`: Electron real, janelas de conteúdo 1920×1080 até 640×480, zoom 100/125/150%, temas, margem e botões acessíveis. Capturas via `webContents.capturePage()` para respeitar o zoom real.
- `BASELINE_SOURCE=/caminho/do/fonte-original npm run test:preservation`: compara fonte anterior e corrigido no mesmo perfil descartável; não simula instalação NSIS.
- `SEVEN_ZIP=/caminho/7z node scripts/verify-installer.cjs dist/LunarX-Parking-Setup-1.0.0.exe`: extrai o instalador e valida ASAR/manifesto contra este fonte.

`EVIDENCE_DIR` muda o destino das evidências. Os testes Electron usam perfis descartáveis ao lado deste diretório, nunca o perfil instalado do usuário. `tests/capture-baseline.cjs` aceita `BASELINE_WEB` para reproduzir capturas anteriores; o fonte original não está duplicado neste ZIP. As evidências desta revisão estão em `evidence/responsividade/`; os demais arquivos de `evidence/` são históricos e não são novas execuções.

## Limites de validação

O build foi feito em Linux com electron-builder e NSIS. Não havia Windows, impressora física ou leitor de tela. Instalação limpa, reinstalação 1.0.0, desinstalação, atalhos efetivos, fila/driver Windows e DPI nativo Windows continuam pendentes. O handler de F11 recebe o evento no Electron; a transição de fullscreen não pode ser verificada sem gerenciador de janelas no modo headless. As filas nos testes Chromium são simuladas; não significam impressão em papel. PDFs de comprovante e relatório foram gerados pelo Electron real.

Não há mudança de chaves, schema, migrações, motor de cálculo, backup, IPC ou serviço de impressão. A continuidade do perfil foi verificada executando as duas versões do fonte na mesma origem e comparando todas as chaves persistidas, os dados do backup e `receipt-printer.json`. Isso não equivale ao teste de reinstalação Windows.
