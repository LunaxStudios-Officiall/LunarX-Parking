# LunarX Parking 1.0.0 — Windows r4, impressão e segurança

**Estado: compilado para avaliação; não aprovado para distribuição operacional.** Não foi possível instalar ou executar o instalador em Windows neste ambiente Linux, nem testar impressora física, atualização ou preservação dos dados anteriores.

## Alterações

- `main.js` e `preload.js`: origem `lunarx://app` e ID `com.lunarxparking.lx` preservados. Produção remove menu nativo, desativa DevTools, bloqueia F12 e Ctrl+Shift+I/J/C/K; F11 alterna tela cheia e Escape sai dela. Renderer isolado, sandbox, Node desativado, navegação/popup e permissões restringidas. A ponte IPC aceita somente `receipt` e `report` do frame principal da janela confiável; não aceita HTML, caminhos ou comandos arbitrários.
- `web/assets/js/services/printing.js`: comprovantes encaminhados uma vez à impressora padrão via spooler; falha oferece PDF e não altera a venda. Relatórios e fechamentos abrem salvamento PDF; no navegador, `window.print()` permanece. Conteúdo dinâmico existente usa escape; CPF removido do comprovante do Clube por privacidade. Outras funções e dados financeiros não foram alterados intencionalmente.
- `web/assets/css/print.css`: impressão de recibos preserva largura de 80 mm; relatórios usam layout A4. A saída física depende das capacidades e configuração do driver; 80 mm é largura de papel e não diâmetro do rolo. Não há comandos USB diretos.
- `web/index.html`: CSP local. A compatibilidade com manipuladores HTML existentes exige `script-src 'unsafe-inline'`, uma limitação que reduz a proteção contra injeção; não há `unsafe-eval`. Nenhuma promessa de proteção contra inspeção ou engenharia reversa é feita.
- `web/release-manifest.json`: recalculado para 28 arquivos, excluindo o próprio manifesto. Evidências históricas de testes foram omitidas do pacote; o código e os recursos de execução permanecem. `nsis-custom/` adapta o roteiro NSIS para gerar o desinstalador na instalação, sem assinatura prévia; este fluxo não foi testado no Windows. A licença do código próprio permanece pendente.

## Origem e ferramentas

ZIP original recebido: 3.775.584 bytes, SHA-256 `789d6432b9e25fd8781307e3837e49b64e24841fa669fec00b87b822aa787d20`, preservado no workspace. Ponto de partida: projeto nativo anterior, Electron 35.7.5 e origem `lunarx://app`. Revisão r4 compilada em Linux x86-64 com Node 24.19.0, npm 11.9.0, Electron 45.2.3, electron-builder 26.18.0, NSIS 3.0.4.1 e Wine 10.0. Sem certificado Authenticode: o Windows pode avisar sobre editor desconhecido. Não foi alterado nem recompilado Android.

## Evidências e limites

| Verificação | Resultado | Evidência e limitações |
|---|---|---|
| Sintaxe JavaScript e manifesto | PASS | `node --check`; 28 caminhos, tamanhos e hashes conferidos |
| Testes isolados de seleção e escape | PASS | `npm test`: 5 testes da ponte simulada e 1 do manifesto; não são impressão real |
| Janela Electron em Linux, produção simulada | PASS | Menu nulo, F12 não abriu DevTools, F11 entrou e saiu de tela cheia; perfil sintético isolado. Não é teste Windows instalado |
| PDF A4 pela ponte IPC real em Linux | PASS | PDF de uma página, texto selecionável `RECEBIDO PIX R$ 50,00` e `PENDÊNCIAS EM ABERTO R$ 15,00`; destino do diálogo simulado; raster inspecionado |
| Instalador NSIS offline, compilação cruzada | PASS | `electron-builder --win nsis --x64 --publish never`; arquivo PE/NSIS e conteúdo ASAR verificados |
| Instalar, abrir, remover menu e F11 no Windows instalado | NOT_RUN | Nenhum host Windows disponível |
| Comprovante silencioso e Epson 80 mm | NOT_RUN | Nenhum Windows/printer disponível; callback indica apenas submissão |
| Caixa, dívidas, relatório mensal/anual e restauração de backup de ponta a ponta | NOT_RUN | Não há prova de reconciliação nem de atualização in-place |
| PDF nos diversos relatórios Windows, cancelamento do diálogo e fluxo sem impressora real | NOT_RUN | Testes simulados não substituem o sistema Windows |
| Auditoria npm | PARCIAL | `npm audit --omit=dev`: 0; auditoria completa: 6 moderadas em electron-builder e dependências de build (`@electron/universal`, `app-builder-lib`, `dmg-builder`, `electron-builder`, `electron-builder-squirrel-windows`, `minimatch`); revisar antes de distribuir |
| Chaves e senhas no pacote de fontes | PASS | Verificação de nomes/extensões e conteúdo; não inclui Android, keystores, backups ou node_modules |

## Verificação a fazer com a impressora

Em Windows com perfil de teste e dados fictícios, defina a Epson como impressora padrão no Windows; confirme papel 80 mm no driver; instale o aplicativo, emita entrada, saída e reimpressão, verifique conteúdo, largura, acentos, cortes e uma única tarefa por ação. Repita com outra impressora padrão e sem impressora; confira a opção PDF e a preservação da transação. Gere relatórios e fechamento em PDF A4 e confira valores. Teste atualização sobre uma instalação anterior com backup disponível; valide dívidas e movimentos antes e depois. Não se comprovou impressão física nem compatibilidade de atualização.

O aplicativo mantém nome, versão 1.0.0, ID, origem `lunarx://app`, namespace `lunarx_parking_modular_v1_*`, schema e backup formato 3 no código. Mesmo assim, a atualização do Electron 35 para 45 não foi testada com dados reais ou sintéticos no Windows. Backup deve ser feito antes de atualizar ou desinstalar. O próprio usuário controla o computador e pode inspecionar arquivos: desativar DevTools não protege dados por si só.

Comandos principais: `npm ci`, `npm test`, `npm audit`, `npm audit --omit=dev`, `npx electron-builder --win nsis --x64 --publish never`, `node --check`, `pdftotext`, `pdfinfo`. Fontes legíveis e lockfile no arquivo de fontes; licença própria pendente. Nenhuma chave ou senha de assinatura foi usada na compilação Windows.

Teste adicional em Linux: a ponte IPC salvou PDF mesmo com a janela oculta e, sem impressora padrão, ofereceu e gerou PDF alternativo; seleções do diálogo foram simuladas. Esses resultados não comprovam comportamento no Windows.

## Evidência adicional do runner Windows

Instalação silenciosa e processo iniciado no runner Windows descartável; UI, impressão, persistência e desinstalação NÃO foram validadas.
