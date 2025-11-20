const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Servir archivos estáticos de la carpeta public
app.use(express.static(path.join(__dirname, "..", "public")));

const players = {};

io.on("connection", socket => {
    console.log("🟢 Usuario conectado:", socket.id);

    // Inicializar jugador
    players[socket.id] = { 
        x: 0, 
        y: 0, 
        color: "#" + Math.floor(Math.random()*16777215).toString(16) 
    };

    // Enviar jugadores actuales
    io.emit("updatePlayers", players);

    // Recibir movimiento
    socket.on("playerMove", data => {
        players[socket.id] = data;
        io.emit("updatePlayers", players);
    });

    // Cuando se desconecta
    socket.on("disconnect", () => {
        delete players[socket.id];
        io.emit("updatePlayers", players);
        console.log("🔴 Usuario desconectado:", socket.id);
    });
});

// Iniciar servidor
server.listen(3000, () => {
    console.log("Servidor funcionando en http://localhost:3000");
});
