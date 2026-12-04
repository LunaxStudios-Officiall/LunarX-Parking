# LunarX Parking 1.0.0

Projeto modular offline com Electron para Windows x64. Autor: LunarX Studios. App ID: `com.lunarxparking.lx`. Esta revisão corrige diálogos, apresentação da preferência de impressora e redimensionamento da janela; mantém versão 1.0.0, schema 3 e backup formato 3.

Leia [README_RESPONSIVIDADE_PTBR.md](README_RESPONSIVIDADE_PTBR.md) para compilar, reproduzir os testes e consultar os limites reais de validação.

Com Node.js 24/npm: `npm ci`, `npm run manifest`, `npm test`, `npm run build:win -- --publish never`. O instalador NSIS completo sai em `dist/LunarX-Parking-Setup-1.0.0.exe`. As dependências são de desenvolvimento; não há download adicional em runtime.

A impressora de comprovantes é escolhida e lembrada apenas pelo aplicativo; a preferência não muda a impressora padrão do Windows. Relatórios/fechamentos usam PDF A4. O recibo usa o driver e o papel configurados na fila; teste o driver Epson/80 mm no Windows. A confirmação indica envio à fila, sem afirmar impressão física.

Preserve o perfil existente, a origem `lunarx://app` e as chaves `lunarx_parking_modular_v1_*`. Faça backup antes de instalar sobre um produto existente. A reinstalação NSIS e impressão física ainda precisam de validação Windows. Produção mantém menu removido, DevTools restrito, contextIsolation, sandbox e validação IPC; F11 permanece no código original.

A licença do código próprio segue pendente: veja `LICENSING_PENDING.md`. Não distribua dados reais, credenciais ou material privado. Relatórios antigos e `README_PRINTER_FIX.md` são históricos; as evidências atuais ficam em `evidence/responsividade/`.
