const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const statusEl=document.getElementById("status"),joinBtn=document.getElementById("join");
let ws=null, me=null, players=[], joined=false, started=false, keys={}, mouse={x:600,y:350}, lastMove=0;
const W=canvas.width,H=canvas.height;
function connect(){const proto=location.protocol==="https:"?"wss":"ws";ws=new WebSocket(`${proto}://${location.host}`);
ws.onopen=()=>ws.send(JSON.stringify({type:"join",name:document.getElementById("name").value||"Player"}));
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==="joined"){me=m.playerId;joined=true;statusEl.textContent="Đã vào phòng "+m.room+" · Đang chờ đủ 3 người...";}
if(m.type==="state"){players=m.players||[];if(m.waiting)statusEl.textContent=`Đang chờ người chơi... (${players.length}/3)`;}
if(m.type==="start"){started=true;statusEl.textContent="ĐỦ 3 NGƯỜI! SINH TỒN!";}}
ws.onclose=()=>{statusEl.textContent="Mất kết nối máy chủ. Tải lại trang để thử lại.";};}
joinBtn.onclick=()=>{if(!ws||ws.readyState!==1){statusEl.textContent="Đang kết nối...";connect();} };
window.addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;});window.addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false;});
canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*W/r.width;mouse.y=(e.clientY-r.top)*H/r.height;});
canvas.addEventListener("pointerdown",e=>{if(!started||!ws||ws.readyState!==1)return;const p=players.find(x=>x.id===me);if(!p)return;ws.send(JSON.stringify({type:"shoot",angle:Math.atan2(mouse.y-p.y,mouse.x-p.x)}));});
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle="#294b3b";ctx.fillRect(0,0,W,H);
ctx.strokeStyle="#355b46";ctx.lineWidth=1;for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
ctx.strokeStyle="#60a5fa";ctx.lineWidth=5;ctx.beginPath();ctx.arc(600,350,290,0,Math.PI*2);ctx.stroke();
players.forEach(p=>{ctx.fillStyle=p.id===me?"#facc15":"#fb7185";ctx.fillRect(p.x-12,p.y-12,24,24);ctx.fillStyle="white";ctx.font="14px Arial";ctx.textAlign="center";ctx.fillText(p.name,p.x,p.y-20);});
ctx.fillStyle="#fff";ctx.font="16px Arial";ctx.textAlign="left";ctx.fillText(started?"SURVIVE!":"WAITING FOR PLAYERS",18,28);
if(joined&&!started){ctx.fillStyle="#fde68a";ctx.fillText(`Players: ${players.length}/3`,18,52);}
requestAnimationFrame(draw);}
function loop(t){if(started&&me&&ws&&ws.readyState===1&&t-lastMove>50){const p=players.find(x=>x.id===me);if(p){let dx=0,dy=0;if(keys.w||keys.arrowup)dy-=1;if(keys.s||keys.arrowdown)dy+=1;if(keys.a||keys.arrowleft)dx-=1;if(keys.d||keys.arrowright)dx+=1;if(dx||dy){const len=Math.hypot(dx,dy)||1;ws.send(JSON.stringify({type:"move",x:p.x+dx/len*9,y:p.y+dy/len*9}));}}lastMove=t;}requestAnimationFrame(loop);}
draw();requestAnimationFrame(loop);