const socket = io();

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const PLAYER_SIZE = 40;
let player = {
    x: Math.random() * (canvas.width - PLAYER_SIZE),
    y: Math.random() * (canvas.height - PLAYER_SIZE),
    color: "#" + Math.floor(Math.random() * 16777215).toString(16),
    sprite: new Image()
};
player.sprite.src = "assets/avatar.png";

let players = {};
let obstacles = [];

// Teclas presionadas
const keys = {};
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

// Movimiento con colisiones
function movePlayer() {
    const speed = 5;
    let newX = player.x;
    let newY = player.y;

    if(keys["ArrowUp"] || keys["w"]) newY -= speed;
    if(keys["ArrowDown"] || keys["s"]) newY += speed;
    if(keys["ArrowLeft"] || keys["a"]) newX -= speed;
    if(keys["ArrowRight"] || keys["d"]) newX += speed;

    // Limites canvas
    newX = Math.max(0, Math.min(canvas.width - PLAYER_SIZE, newX));
    newY = Math.max(0, Math.min(canvas.height - PLAYER_SIZE, newY));

    // Colisión con obstáculos
    const collides = obstacles.some(o => 
        newX < o.x + o.width &&
        newX + PLAYER_SIZE > o.x &&
        newY < o.y + o.height &&
        newY + PLAYER_SIZE > o.y
    );

    if(!collides){
        player.x = newX;
        player.y = newY;
    }

    socket.emit("playerMove", { x: player.x, y: player.y });
}

// Dibujar todo
function draw(){
    ctx.fillStyle = "#2c2c2c";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    // Dibujar obstáculos
    ctx.fillStyle = "#555";
    obstacles.forEach(o => ctx.fillRect(o.x, o.y, o.width, o.height));

    // Dibujar jugadores
    for(let id in players){
        const p = players[id];

        if(p.sprite && typeof p.sprite !== "string"){
            ctx.drawImage(p.sprite, p.x, p.y, PLAYER_SIZE, PLAYER_SIZE);
        } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, PLAYER_SIZE, PLAYER_SIZE);
        }

        // Burbujas de chat con emojis
        if(p.bubble){
            ctx.fillStyle = "white";
            ctx.font = "16px Arial";
            ctx.textAlign = "center";
            ctx.fillText(p.bubble, p.x + PLAYER_SIZE/2, p.y - 10);
        }
    }

    requestAnimationFrame(draw);
}

draw();
setInterval(movePlayer, 50);

// Actualizar jugadores y sprites
socket.on("updatePlayers", data => {
    players = data;
    for(let id in players){
        if(players[id].sprite && typeof players[id].sprite === "string"){
            const img = new Image();
            img.src = players[id].sprite;
            players[id].sprite = img;
        }
    }
});

// Recibir obstáculos
socket.on("updateObstacles", data => obstacles = data);

// ---------------------
// Chat lateral
// ---------------------
const messages = document.getElementById("messages");
const input = document.getElementById("msg-input");
const sendBtn = document.getElementById("send-btn");

sendBtn.onclick = () => {
    if(input.value.trim() !== ""){
        socket.emit("sendMessage", input.value);
        input.value = "";
    }
};

socket.on("receiveMessage", data => {
    const p = document.createElement("p");
    p.textContent = `${data.id.substring(0,5)}: ${data.msg}`;
    messages.appendChild(p);
    messages.scrollTop = messages.scrollHeight;
});
