const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "..", "public")));

const canvasWidth = 800;
const canvasHeight = 600;
const PLAYER_SIZE = 30;

// Guardar jugadores y mensajes
const players = {};
const messages = [];

io.on("connection", socket => {
    console.log("🟢 Usuario conectado:", socket.id);

    // Spawn aleatorio dentro del canvas
    const spawnX = Math.random() * (canvasWidth - PLAYER_SIZE);
    const spawnY = Math.random() * (canvasHeight - PLAYER_SIZE);

    players[socket.id] = { 
        x: spawnX, 
        y: spawnY, 
        color: "#" + Math.floor(Math.random()*16777215).toString(16),
        bubble: "" // mensaje sobre jugador
    };

    // Enviar jugadores actuales
    io.emit("updatePlayers", players);

    // Movimiento de jugador
    socket.on("playerMove", data => {
        players[socket.id].x = data.x;
        players[socket.id].y = data.y;
        io.emit("updatePlayers", players);
    });

    // Chat
    socket.on("sendMessage", msg => {
        // Burbujas sobre jugador
        players[socket.id].bubble = msg;
        io.emit("updatePlayers", players);

        // Limpiar burbuja después de 5 segundos
        setTimeout(() => {
            if(players[socket.id]){
                players[socket.id].bubble = "";
                io.emit("updatePlayers", players);
            }
        }, 5000);

        // Chat lateral
        io.emit("receiveMessage", { id: socket.id, msg });
    });

    // Desconexión
    socket.on("disconnect", () => {
        delete players[socket.id];
        io.emit("updatePlayers", players);
        console.log("🔴 Usuario desconectado:", socket.id);
    });
});

// Iniciar servidor
server.listen(3000, () => console.log("Servidor funcionando en http://localhost:3000"));
