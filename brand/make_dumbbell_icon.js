const {chromium}=require('playwright');const fs=require('fs');
const bg=process.argv[2]||'#56EA98', ink='#04140B';
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>
<g transform="rotate(-30 50 50)" fill="${ink}">
<rect x="30" y="46" width="40" height="8" rx="2"/>
<rect x="21" y="30" width="10" height="40" rx="3"/><rect x="12" y="36" width="8" height="28" rx="3"/>
<rect x="69" y="30" width="10" height="40" rx="3"/><rect x="80" y="36" width="8" height="28" rx="3"/>
</g></svg>`;
fs.writeFileSync('rep-dumbbell.svg',svg);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1024,height:1024}});await p.setContent('<body style=margin:0>'+svg.replace('<svg ','<svg width="1024" height="1024" '));await p.screenshot({path:'icon.png'});await b.close()})();
