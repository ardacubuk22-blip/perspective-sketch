// Small, dependency-free raster PDF writer. A3/A4 paper, fit-to-page; not a measured CAD print.
const MM=72/25.4;
export function sheetLayout(format,aspect){
 if(!['A3','A4'].includes(format)||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid sheet');
 let [w,h]=(format==='A3'?[297,420]:[210,297]).map(n=>n*MM);
 if(aspect>1)[w,h]=[h,w];
 const margin=10*MM,iw=Math.min(w-2*margin,(h-2*margin)*aspect),ih=iw/aspect;
 return {w,h,iw,ih,x:(w-iw)/2,y:(h-ih)/2};
}
export function sheetPDF(jpeg,width,height,format='A4'){
 if(!(jpeg instanceof Uint8Array)||jpeg.length<4||jpeg[0]!==255||jpeg[1]!==216||!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0)throw Error('Invalid image');
 const {w,h,iw,ih,x,y}=sheetLayout(format,width/height);
 const n=x=>Number(x.toFixed(4)),e=new TextEncoder(),chunks=[],offsets=[0];let bytes=0;
 const add=v=>{const a=typeof v==='string'?e.encode(v):v;chunks.push(a);bytes+=a.length};
 const obj=(i,s)=>{offsets[i]=bytes;add(i+' 0 obj\n');add(s);add('\nendobj\n')};
 add('%PDF-1.4\n%PSST\n');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+n(w)+' '+n(h)+'] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>');
 offsets[4]=bytes;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream\nendobj\n');
 const draw='q\n'+n(iw)+' 0 0 '+n(ih)+' '+n(x)+' '+n(y)+' cm\n/Art Do\nQ\n';
 obj(5,'<< /Length '+e.encode(draw).length+' >>\nstream\n'+draw+'endstream');
 const xref=bytes;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
