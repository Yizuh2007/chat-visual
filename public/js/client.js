const socket = io();

// Canvas
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const PLAYER_SIZE = 30;

// Jugador local
let player = {
    x: Math.random() * (canvas.width - PLAYER_SIZE),
    y: Math.random() * (canvas.height - PLAYER_SIZE),
    color: "#" + Math.floor(Math.random() * 16777215).toString(16)
};

// Otros jugadores
let players = {};

// Teclas presionadas
const keys = {};
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

// Función para mover jugador
function movePlayer() {
    const speed = 5;
    if(keys["ArrowUp"] || keys["w"]) player.y -= speed;
    if(keys["ArrowDown"] || keys["s"]) player.y += speed;
    if(keys["ArrowLeft"] || keys["a"]) player.x -= speed;
    if(keys["ArrowRight"] || keys["d"]) player.x += speed;

    // Limitar dentro del canvas
    player.x = Math.max(0, Math.min(canvas.width - PLAYER_SIZE, player.x));
    player.y = Math.max(0, Math.min(canvas.height - PLAYER_SIZE, player.y));

    // Enviar posición al servidor
    socket.emit("playerMove", { x: player.x, y: player.y, color: player.color });
}

// Dibujar mapa y jugadores
function draw() {
    // Fondo tipo plaza
    ctx.fillStyle = "#3c3c3c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Límites del mapa
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);

    // Dibujar jugadores
    for(let id in players){
        const p = players[id];

        // Jugador
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, PLAYER_SIZE, PLAYER_SIZE);

        // Burbujas de chat
        if(p.bubble){
            ctx.fillStyle = "white";
            ctx.font = "14px Arial";
            ctx.textAlign = "center";
            ctx.fillText(p.bubble, p.x + PLAYER_SIZE/2, p.y - 10);
        }
    }

    requestAnimationFrame(draw);
}

draw();
setInterval(movePlayer, 50);

// Recibir posiciones de todos los jugadores
socket.on("updatePlayers", data => {
    players = data;
});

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

// Recibir mensajes del chat lateral
socket.on("receiveMessage", data => {
    const p = document.createElement("p");
    p.textContent = `${data.id.substring(0,5)}: ${data.msg}`;
    messages.appendChild(p);
    messages.scrollTop = messages.scrollHeight;
});
