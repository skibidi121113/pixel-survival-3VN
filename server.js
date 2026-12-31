const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const root = path.join(__dirname, "public");
const server = http.createServer((req, res) => {
  let pathname = decodeURIComponent((req.url || "/").split("?")[0]);
  if (pathname === "/") pathname = "/index.html";
  const file = path.join(root, pathname);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const ext = path.extname(file);
    const types = {".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript"};
    res.writeHead(200, {"Content-Type": types[ext] || "application/octet-stream"});
    res.end(data);
  });
});
const wss = new WebSocket.Server({ server });
let waiting = [];
let rooms = new Map();
let nextRoom = 1;

function send(ws, obj) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj)); }
function broadcast(room, obj) { room.players.forEach(p => send(p.ws, obj)); }
function makeRoom() {
  const room = {id: nextRoom++, players: [], started: false};
  rooms.set(room.id, room);
  return room;
}
wss.on("connection", ws => {
  const player = {ws, id: Math.random().toString(36).slice(2,9), name:"Player", x:0, y:0, hp:100};
  ws.on("message", raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === "join") {
      player.name = String(msg.name || "Player").slice(0,16);
      let room = [...rooms.values()].find(r => !r.started && r.players.length < 3);
      if (!room) room = makeRoom();
      player.room = room;
      player.x = 180 + room.players.length * 150;
      player.y = 180 + room.players.length * 80;
      room.players.push(player);
      send(ws, {type:"joined", room:room.id, playerId:player.id});
      broadcast(room, {type:"state", players:room.players.map(p => ({id:p.id,name:p.name,x:p.x,y:p.y,hp:p.hp})), waiting:room.players.length < 3});
      if (room.players.length === 3) {
        room.started = true;
        broadcast(room, {type:"start"});
      }
    }
    if (msg.type === "move" && player.room) {
      player.x = Math.max(20, Math.min(1180, Number(msg.x) || player.x));
      player.y = Math.max(20, Math.min(680, Number(msg.y) || player.y));
      broadcast(player.room, {type:"state", players:player.room.players.map(p => ({id:p.id,name:p.name,x:p.x,y:p.y,hp:p.hp})), waiting:!player.room.started});
    }
    if (msg.type === "shoot" && player.room && player.room.started) {
      broadcast(player.room, {type:"shot", id:player.id, x:player.x, y:player.y, angle:Number(msg.angle)||0});
    }
  });
  ws.on("close", () => {
    if (!player.room) return;
    const room = player.room;
    room.players = room.players.filter(p => p !== player);
    broadcast(room, {type:"state", players:room.players.map(p => ({id:p.id,name:p.name,x:p.x,y:p.y,hp:p.hp})), waiting:true});
    if (!room.players.length) rooms.delete(room.id);
  });
});
server.listen(PORT, "0.0.0.0", () => console.log("Pixel Survival running on port " + PORT));
