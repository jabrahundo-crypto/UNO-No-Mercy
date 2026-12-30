// Build a portable player with embedded artwork. No external scripts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const path=name=>new URL('../web/'+name,import.meta.url);
const read=name=>readFileSync(path(name),'utf8');
let css=read('style.css');
for(const [name,mime] of [['beasts.webp','image/webp'],['avatars.webp','image/webp'],['gold-logo.webp','image/webp'],['power.woff','font/woff']]){
  css=css.replaceAll('url('+name+')','url(data:'+mime+';base64,'+readFileSync(path(name)).toString('base64')+')');
}
const hashes=[];
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>{
    const src=read(name);
    if(/<\/script/i.test(src))throw Error('Unexpected script tag');
    hashes.push("'sha256-"+createHash('sha256').update(src).digest('base64')+"'");
    return '<script>'+src+'</script>';
  });
html=html.replace("script-src 'self'","script-src "+hashes.join(' ')).replace("font-src 'self'","font-src 'self' data:")
  .replace('</body>','<!--\n'+read('OFL.txt').replaceAll('--','—')+'\n-->\n</body>');
mkdirSync('out',{recursive:true});
writeFileSync('out/ONUPowerHouse.html',html);
