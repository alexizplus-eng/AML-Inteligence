// Offline build for the 2.2 distribution. Uses only the React / Lucide vendor prefix shipped with this project.
// Normal builds can continue using npm ci and npm run build.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const ts=require(process.env.TYPESCRIPT_PATH || 'typescript')
const home=__dirname,src=path.join(home,'src'),web=path.resolve(home,'../backend/aml_intel/web')
let b=fs.readFileSync(path.join(home,'vendor-2.2.js'),'utf8')
const icons=Object.fromEntries([...b.matchAll(/([\w$]+)=I\("(\w+)"/g)].map(([,v,k])=>[k,v]))
const alias={CheckSquare:'SquareCheckBig',HelpCircle:'CircleHelp',UserCircle2:'CircleUserRound',PlayCircle:'CirclePlay',XCircle:'CircleX',Loader2:'LoaderCircle',PlusCircle:'CirclePlus',Globe2:'Earth',AlertTriangle:'TriangleAlert',CheckCircle2:'CircleCheck'}
for(const [k,v] of Object.entries(alias))icons[k]=icons[v]
let modules=[], css='',used=new Set()
for(const file of fs.readdirSync(src,{recursive:true}).sort()){
 if(!/\.tsx?$/.test(file))continue
 const key=file.replaceAll('\\','/').replace(/\.tsx?$/,'')
 const raw=fs.readFileSync(path.join(src,file),'utf8')
 const ast=ts.createSourceFile(file,raw,ts.ScriptTarget.Latest,true)
 for(const node of ast.statements) if(ts.isImportDeclaration(node)&&node.moduleSpecifier.text==='lucide-react'){
   for(const e of node.importClause.namedBindings.elements)used.add((e.propertyName||e.name).text)
 }
 const out=ts.transpileModule(raw,{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:true}})
 if(out.diagnostics.length)throw Error(file+': '+out.diagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')))
 const code=out.outputText.replace(/require\("(\.[^"]+)"\)/g,(_,p)=>{
  const rel=path.posix.normalize(path.posix.join(path.posix.dirname(key),p))
  if(p.endsWith('.css')){css+=fs.readFileSync(path.join(src,rel),'utf8')+'\n';return 'void 0'}
  return 'require('+JSON.stringify(rel)+')'
 })
 modules.push(JSON.stringify(key)+':function(require,exports,module){\n'+code+'\n}')
}
const missing=[...used].filter(k=>!icons[k])
if(missing.length)throw Error('Missing icons '+missing)
const runtime='const __loaded={react:f,"react/jsx-runtime":e,"react-dom/client":kf,"lucide-react":{'+[...used].map(k=>k+':'+icons[k]).join(',')+'}};\n'
const js=b+'\n'+runtime+'const __files={'+modules.join(',\n')+'};\n'+
'function __load(key){if(Object.hasOwn(__loaded,key))return __loaded[key];const m={exports:{}};__loaded[key]=m.exports;__files[key](__load,m.exports,m);return m.exports} __load("main");'
new Function(js)
const digest=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,12)
const jsPath='assets/index-'+digest(js)+'.js',cssPath='assets/index-'+digest(css)+'.css'
fs.mkdirSync(path.join(web,'assets'),{recursive:true})
const html=fs.readFileSync(path.join(home,'index.html'),'utf8').replace('/src/main.tsx','/'+jsPath).replace('</head>','<link rel="stylesheet" href="/'+cssPath+'"></head>')
for(const [file,body] of [[jsPath,js],[cssPath,css],['index.html',html]])fs.writeFileSync(path.join(web,file),body)
fs.cpSync(path.join(home,'public'),web,{recursive:true})
for(const f of fs.readdirSync(path.join(web,'assets')))if(/^index-[A-Za-z0-9_-]+\.(js|css)$/.test(f)&&!['assets/'+f].some(x=>x===jsPath||x===cssPath))fs.unlinkSync(path.join(web,'assets',f))
console.log('Compiled',modules.length,'modules',jsPath,cssPath)

