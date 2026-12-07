const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
  await p.goto('file://'+__dirname+'/reel.html'); await p.waitForTimeout(500);
  const only=process.argv[2];
  const times= only? only.split(',').map(Number) : Array.from({length:465},(_,i)=>i/30);
  for(let i=0;i<times.length;i++){
    await p.evaluate(t=>render(t),times[i]);
    await p.screenshot({path: only?`prev_${times[i]}.jpg`:`f/${String(i).padStart(4,'0')}.jpg`, type:'jpeg', quality:90});
  }
  await b.close();})();
