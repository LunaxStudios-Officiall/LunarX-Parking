import pefile,json,sys
rows=[]
for path in sys.argv[1:]:
 p=pefile.PE(path);strings={}
 for group in getattr(p,'FileInfo',[]):
  for entry in group:
   if entry.Key==b'StringFileInfo':
    for tab in entry.StringTable:strings.update({k.decode():v.decode(errors='replace')for k,v in tab.entries.items()})
 rows.append({'path':path,'machine':hex(p.FILE_HEADER.Machine),'pe_magic':hex(p.OPTIONAL_HEADER.Magic),'strings':strings,'authenticode_certificate_bytes':p.OPTIONAL_HEADER.DATA_DIRECTORY[4].Size,'file_version':[p.VS_FIXEDFILEINFO[0].FileVersionMS>>16,p.VS_FIXEDFILEINFO[0].FileVersionMS&65535,p.VS_FIXEDFILEINFO[0].FileVersionLS>>16,p.VS_FIXEDFILEINFO[0].FileVersionLS&65535]})
print(json.dumps(rows,ensure_ascii=False,indent=2))
