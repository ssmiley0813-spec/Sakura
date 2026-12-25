// 3段階の任務を、ブラウザで最後まで解いてみる(playwright が必要)。node test/play.js <段階 1〜3> <惑星-任務> [画像の名前] [幅] [高さ]
// 解けた数、エラー、はみ出しを出す。sh=縦のはみ出し(px)。画像の名前を付けると /tmp に1手ごとの画像を残す。iPadの画面は、TOUCH=1 を付けて幅と高さを入れる(例 1080 735)。SITE=公開URL を付けると公開サイトで試す
const {chromium}=require('playwright');const [,,MODE,KEY,SHOT,W,H]=process.argv;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+W||390,height:+H||844},deviceScaleFactor:SHOT?2:1,hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH,reducedMotion:SHOT?"no-preference":"reduce"});
const errs=[];p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>m.type()=="error"&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));
await p.addInitScript(m=>{if(!localStorage.getItem("orbit-math-state"))localStorage.setItem("orbit-math-state",JSON.stringify({done:[],cleared:[],xp:0,log:[],scenes:["prologue","tutorial","depart","open0"],guides:["home","map","planet","star","coin","mode","save","db"],story:4,course:0,mode:m,player:{name:"カイ",body:"girl"}}))},+MODE);
await p.goto(process.env.SITE||"file://"+require("path").resolve(__dirname,"../index.html"));await p.waitForTimeout(300);
const [ci,li]=KEY.split("-").map(Number);await p.evaluate(ci=>go("planet",{ci},true),ci);await p.waitForTimeout(700);
await p.evaluate(([ci,li])=>{startMission(ci,li)},[ci,li]);await p.waitForTimeout(200);
const cut=async t=>{const ks=(await p.$$eval('.keys [data-key]',b=>b.map(x=>x.dataset.key))).filter(k=>k.length>1&&k!='clear'),o=[];while(t){const k=ks.find(k=>t.startsWith(k))||t[0];o.push(k==="、"?",":k);t=t.slice(k.length)}return o}; // ⁿ⁻¹ のように長いキーもある
let shots=0,n=0,over=[];const shot=async t=>{if(SHOT)await p.screenshot({path:`/tmp/${SHOT}-${MODE}-${KEY}-${String(shots++).padStart(2,"0")}${t}.png`})};
const D=await p.evaluate(k=>DRILLS[k],KEY);const probs=[...D.set,D.real];let k=0;
for(let g=0;g<200;g++){ if(!await p.$(".scene"))break;
 if(await p.$(".work .work-now *")){const P=probs[k];const list=(MODE==1?P.steps:MODE==2?P.build:P.write)||[{kind:P.kind,ans:P.ans}];
  for(const [si,s] of list.entries()){ if(SHOT){await p.waitForTimeout(si?1500:200);await shot("q")}
   const o=await p.evaluate(()=>{const s=document.querySelector(".scene"),x=document.querySelector(".scene-box");const bad=[...x.querySelectorAll("button,p:not(.scene-live),.work-ex,.work-line")].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.textContent.slice(0,40));return{sh:s.scrollHeight-innerHeight,sw:s.scrollWidth-innerWidth,bad}});
   if(o.sh>4||o.sw>0||o.bad.length)over.push(`${k+1}-${si+1}:${JSON.stringify(o)}`);
   if(s.pick){await p.click('.work [data-pick="0"]')}
   else if(s.fill){const A=[...s.fill.matchAll(/\[([^\]]*)\]/g)].map(m=>m[1]);for(const [i,a] of A.entries()){await p.click(`[data-slot="${i}"]`);for(const c of await cut(a))await p.click(`.keys [data-key="${c}"]`)}if(SHOT)await shot("f");await p.click("[data-go]")}
   else if(s.parts){const seq=await p.evaluate(s=>{let f=null;(function go(u,t){if(f)return;if(u.length&&(s.list||!/^\+?\d+$/.test(Judge.joined(s,u))||Judge.joined(s,u)===s.ans)&&Judge.check(s.kind,s.ans,Judge.joined(s,u)).ok){f=u;return}if(u.length<7)for(let i=0;i<s.parts.length;i++)if(!u.includes(i)&&u.length<7)go([...u,i],t+s.parts[i])})([],"");return f},s);for(const i of seq)await p.click(`[data-part="${i}"]`);if(SHOT)await shot("p");await p.click(".work [data-go]")}
   else{for(const c of await cut(s.ans)){const e=await p.$(`.keys [data-key="${c}"]`);if(!e)throw Error("キーがない "+c+" "+s.ans);await e.click()}if(SHOT)await shot("w");await p.click("[data-go]")}
   n++;}
  k++;await p.waitForFunction(()=>!document.querySelector(".work"),null,{timeout:9000});if(SHOT){await p.waitForTimeout(300);await shot("done")}continue}
 if(await p.$(".scene-choice [data-pick]")){const i=k==0&&MODE==1?0:Math.min(1,await p.locator(".scene-choice [data-pick]").count()-1);await p.click(`.scene-choice [data-pick="${i}"]`);continue}
 if(await p.$(".scene-next:not([hidden])")){await p.click(".scene-next");await p.waitForTimeout(SHOT?60:5)}}
const st=await p.evaluate(()=>({done:state.done,modes:state.modes,xp:state.xp}));console.log(MODE,KEY,"手順",n,"問",k,JSON.stringify(st),errs.length?errs:"",over.length?over.join(" "):"");await b.close()})().catch(e=>{console.log("NG",MODE,KEY,e.message.slice(0,300));process.exit(1)})
