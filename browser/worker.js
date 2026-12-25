'use strict';
// A separate worker holds only the current tab's case. All modules come from this file.
let lib, pdf, mem, fn, ocrWait, serial=0;
const docs=new Map(), decoder=new TextDecoder('utf-16le');
const progress=message=>postMessage({progress:message});
function bytes(s) {
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
  return Uint8Array.from(atob(s),x=>x.charCodeAt(0));
}
async function unpack(key){
  const stream=new Blob([bytes(lib[key])]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function address(key,type='text/javascript'){
  return URL.createObjectURL(new Blob([await unpack(key)],{type}));
}
async function start(pack){
  lib=pack;
  progress('Loading the local PDF reader…');
  const mod=await import(await address('pdf'));
  const pdfBin=await unpack('pdfwasm');
  const pdfURL=URL.createObjectURL(new Blob([pdfBin],{type:'application/wasm'}));
  pdf=await mod.init({wasmBinary:pdfBin,locateFile:()=>pdfURL});
  pdf.PDFiumExt_Init();
  mem=pdf.pdfium;
  progress('Loading the screening rules…');
  self.localPythonWasm=await address('pywasm','application/wasm');
  const {loadPyodide}=await import(await address('py'));
  const py=await loadPyodide({
    indexURL:'file:///offline/',packageBaseUrl:'file:///offline/',
    lockFileContents:new TextDecoder().decode(await unpack('lock')),
    stdLibURL:await address('stdlib','application/zip'),
    createPyodideModule:(await import(await address('pyasm'))).default
  });
  py.FS.writeFile('/desk.zip',await unpack('app'));
  py.runPython("import sys;sys.path.insert(0,'/desk.zip');import desk");
  fn=py.globals.get('desk');
  lib=null;
  return true;
}
function allocate(size){
  const p=mem.wasmExports.malloc(size);
  if(!p)throw new Error('Memory limit. Try a smaller report.');
  return p;
}
function release(p){mem.wasmExports.free(p)}
function open(data){
  if(data.length>40*1024*1024||!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))
    throw new Error('Choose a valid PDF up to 40 MB.');
  const pos=allocate(data.length);
  mem.HEAPU8.set(data,pos);
  const handle=pdf.FPDF_LoadMemDocument(pos,data.length,'');
  if(!handle){release(pos);throw new Error('Cannot open this PDF. Check the original file and whether it is password protected.')}
  return {handle,pos,count:pdf.FPDF_GetPageCount(handle)};
}
function close(d){if(d){pdf.FPDF_CloseDocument(d.handle);release(d.pos)}}
function withPage(d,n,task){
  if(!d||!Number.isInteger(n)||n<1||n>d.count)throw new Error('The original page is unavailable.');
  const page=pdf.FPDF_LoadPage(d.handle,n-1);
  if(!page)throw new Error('The page could not be opened.');
  try{return task(page)}finally{pdf.FPDF_ClosePage(page)}
}
function read(page){
  const tp=pdf.FPDFText_LoadPage(page);
  if(!tp)throw new Error('The text layer is unreadable.');
  const space=allocate(32);
  try{
    const count=pdf.FPDFText_CountChars(tp);
    if(count>300000)throw new Error('Too much text on this page. Verify it manually.');
    function cell(l,t,r,b){
      const size=pdf.FPDFText_GetBoundedText(tp,l,t,r,b,0,0);
      if(size<1)return '';
      if(size>350000)throw new Error('Text limit exceeded.');
      const ptr=allocate(2*(size+1));
      try{
        const len=pdf.FPDFText_GetBoundedText(tp,l,t,r,b,ptr,size+1);
        return decoder.decode(mem.HEAPU8.subarray(ptr,ptr+2*Math.min(size,len))).replace(/\0+$/,'');
      }finally{release(ptr)}
    }
    const text=cell(0,pdf.FPDF_GetPageHeight(page),pdf.FPDF_GetPageWidth(page),0)
      .replace(/\r\n?/g,'\n').replace(/\x02/g,'-');
    const api={count,cell,char:i=>pdf.FPDFText_GetUnicode(tp,i),box(i){
      if(!pdf.FPDFText_GetCharBox(tp,i,space,space+8,space+16,space+24))return [0,0,0,0];
      return [0,16,8,24].map(k=>mem.getValue(space+k,'double'));
    },find(term){
      const n=(term.length+1)*2, ptr=allocate(n);
      try{
        mem.stringToUTF16(term,ptr,n);
        const search=pdf.FPDFText_FindStart(tp,ptr,0,0);
        if(!search)return null;
        try{
          if(!pdf.FPDFText_FindNext(search))return null;
          return [pdf.FPDFText_GetSchResultIndex(search),pdf.FPDFText_GetSchCount(search)];
        }finally{pdf.FPDFText_FindClose(search)}
      }finally{release(ptr)}
    }};
    let tables=[],issue='';
    if(/Client\/Submitted Data|Input Information/i.test(text)){
      try{tables=JSON.parse(fn.columns(api))}catch(e){issue='Check the comparison columns on this page.'}
      if(!tables.length)issue='Original comparison columns could not be separated. Verify their values manually.';
    }
    return {text,tables,issue,method:'embedded text',status:text.trim()?'text':'no_text'};
  }finally{release(space);pdf.FPDFText_ClosePage(tp)}
}
function draw(page,zoom){
  const w=pdf.FPDF_GetPageWidth(page),h=pdf.FPDF_GetPageHeight(page);
  if(!Number.isFinite(w+h)||w<=0||h<=0)throw new Error('Invalid page dimensions.');
  const scale=Math.min(zoom,4600/Math.max(w,h),Math.sqrt(10000000/(w*h)));
  const width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale));
  const bmp=pdf.FPDFBitmap_Create(width,height,1);
  if(!bmp)throw new Error('Could not render the original page.');
  try{
    pdf.FPDFBitmap_FillRect(bmp,0,0,width,height,0xffffffff);
    pdf.FPDF_RenderPageBitmap(bmp,page,0,0,width,height,0,0);
    const ptr=pdf.FPDFBitmap_GetBuffer(bmp), stride=pdf.FPDFBitmap_GetStride(bmp);
    const pixels=new Uint8ClampedArray(width*height*4);
    for(let i=0;i<height;i++){
      const row=ptr+stride*i;
      pixels.set(mem.HEAPU8.subarray(row,row+width*4),i*width*4)
    }
    for(let i=0;i<pixels.length;i+=4){const b=pixels[i];pixels[i]=pixels[i+2];pixels[i+2]=b}
    const canvas=new OffscreenCanvas(width,height);
    canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
    return canvas.convertToBlob({type:'image/png'});
  }finally{pdf.FPDFBitmap_Destroy(bmp)}
}
function ocr(image){
  return new Promise((resolve,reject)=>{
    ocrWait={resolve,reject};
    postMessage({scan:image})
  })
}
async function ingest({data,identity,recognise}){
  if(identity&&data.type?.startsWith('image/'))return JSON.parse(fn.scan_id((await ocr(data)).text));
  const d=open(new Uint8Array(await data.arrayBuffer()));
  let scanned=0,total=0;
  try{
    const limit=identity?4:500;
    if(!d.count||d.count>limit)throw new Error('Choose a PDF with 1 to '+limit+' pages.');
    const pages=[],previews=[];
    for(let i=1;i<=d.count;i++){
      progress('Reading page '+i+' of '+d.count);
      if(identity)previews.push(await withPage(d,i,page=>draw(page,2)));
      let p;
      try{p=withPage(d,i,read)}catch(e){p={text:'',tables:[],status:'error',issue:'The text layer is unreadable.'}}
      if(!p.text.trim()||(identity&&p.text.trim().length<25)){
        if((recognise||identity)&&scanned<40){
          scanned++;
          progress('Reading scanned page '+i+' of '+d.count+' with local OCR…');
          try{
            const r=await ocr(await withPage(d,i,page=>draw(page,3)));
            p={text:r.text,tables:[],method:'OCR',status:'ocr',issue:'Check scanned text against this page.'};
          }catch(e){p.issue='OCR could not read this page. Check the original.'}
        }else p.issue='No text was available. Review the original or use OCR for up to 40 pages.';
      }
      if(!p.text.trim())p.issue='No readable text. This page was not checked.';
      total+=p.text.length;
      if(total>12000000)throw new Error('Too much text. Upload smaller reports separately.');
      pages.push({...p,page:i});
    }
    if(identity)return {...JSON.parse(fn.scan_id(pages.map(p=>p.text).join('\n'))),previews,
      incomplete:pages.some(p=>!p.text.trim())};
    progress('Checking report layout and record boundaries…');
    const id=++serial;
    const result=JSON.parse(fn.parse(id,JSON.stringify(pages)));
    docs.set(id,d);
    return {...result,id,scanned};
  }finally{if(![...docs.values()].includes(d))close(d)}
}
async function task(m){
  if(m.op==='init')return start(m.assets);
  if(m.op==='add')return ingest(m);
  if(m.op==='remove'){close(docs.get(m.doc));docs.delete(m.doc);fn.remove(m.doc);return true}
  if(m.op==='page')return withPage(docs.get(m.doc),m.page,p=>draw(p,2));
  if(m.op==='compare')return JSON.parse(fn.compare(JSON.stringify(m.profile)));
  if(m.op==='fields')return JSON.parse(fn.scan_id(m.text));
  throw new Error('Unknown action.');
}
self.onmessage=async({data:m})=>{
  if(m.ocr){
    if(ocrWait){if(m.error)ocrWait.reject(new Error(m.error));else ocrWait.resolve(m.ocr);ocrWait=null}
    return
  }
  try{postMessage({id:m.id,result:await task(m)})}
  catch(e){
    if(m.op==='init')console.error(String(e.stack||e).slice(0,840));
    const safe=!(e.name==='PythonError'||e.name==='RuntimeError'||e.name==='TypeError');
    postMessage({id:m.id,error:safe?e.message:'This file could not be processed. Check its layout or open the original.',kind:e.name})
  }
};
