// Generate icon-192.png / icon-512.png with zero dependencies (Node zlib only).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
function crc32(buf){let t=crc32.t;if(!t){t=crc32.t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}}let c=0xFFFFFFFF;for(const b of buf)c=t[(c^b)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const body=Buffer.concat([Buffer.from(type),data]);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc]);}
function png(size){
  const raw=Buffer.alloc(size*(size*3+1));
  const inR=(x,y,x0,y0,x1,y1)=>x>=x0&&x<x1&&y>=y0&&y<y1;
  for(let y=0;y<size;y++){let o=y*(size*3+1);raw[o++]=0;
    for(let x=0;x<size;x++){
      let c=[0,122,255]; const u=size/512, X=x/u, Y=y/u;
      if(inR(X,Y,82,94,430,424))c=[255,255,255];
      if(inR(X,Y,82,94,430,186))c=[255,59,48];
      if(inR(X,Y,196,238,316,258)||inR(X,Y,246,238,266,368)||inR(X,Y,196,348,316,368))c=[0,122,255];
      raw[o++]=c[0];raw[o++]=c[1];raw[o++]=c[2];
    }}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
writeFileSync(new URL('../icon-192.png',import.meta.url),png(192));
writeFileSync(new URL('../icon-512.png',import.meta.url),png(512));
console.log('icons generated');
