'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),root=path.resolve(__dirname,'../web'),file=path.join(root,'release-manifest.json'),m=JSON.parse(fs.readFileSync(file));
for(const item of m.files){const b=fs.readFileSync(path.join(root,item.path));item.size=b.length;item.sha256=crypto.createHash('sha256').update(b).digest('hex');}
m.generated_at_utc=new Date().toISOString();m.validation.responsive_revision='Veja evidence/responsividade e README_RESPONSIVIDADE_PTBR.md; evidências anteriores são históricas.';fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');console.log(`Manifesto recalculado: ${m.files.length} arquivos, versão ${m.version}.`);
