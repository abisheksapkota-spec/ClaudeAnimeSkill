// node thumb/shot.mjs out/thumbnail.png
import { chromium } from 'playwright';import path from 'path';
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('file://'+path.resolve('thumb/thumb.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);await p.screenshot({path:process.argv[2]});await b.close();
