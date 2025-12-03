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
const PLAYER_SIZE = 40;

// Obstáculos simples: array de rectángulos {x, y, width, height}
const obstacles = [
    {x: 200, y: 150, width: 100, height: 20},
    {x: 400, y: 300, width: 20, height: 150},
    {x: 600, y: 100, width: 150, height: 20}
];

// Salas de juego
const rooms = {};

io.on("connection", socket => {
    console.log("🟢 Usuario conectado:", socket.id);

    // Sala por defecto
    const room = "room1";
    if(!rooms[room]) rooms[room] = {};

    // Spawn aleatorio que no choque con paredes
    let spawnX, spawnY, collides;
    do {
        spawnX = Math.random() * (canvasWidth - PLAYER_SIZE);
        spawnY = Math.random() * (canvasHeight - PLAYER_SIZE);
        collides = obstacles.some(o => 
            spawnX < o.x + o.width &&
            spawnX + PLAYER_SIZE > o.x &&
            spawnY < o.y + o.height &&
            spawnY + PLAYER_SIZE > o.y
        );
    } while(collides);

    rooms[room][socket.id] = {
        x: spawnX,
        y: spawnY,
        color: "#" + Math.floor(Math.random()*16777215).toString(16),
        bubble: "",
        sprite: "assets/avatar.png"
    };

    socket.join(room);

    io.to(room).emit("updatePlayers", rooms[room]);
    io.to(room).emit("updateObstacles", obstacles);

    // Movimiento con colisiones
    socket.on("playerMove", data => {
        let p = rooms[room][socket.id];
        if(!p) return;

        let newX = data.x;
        let newY = data.y;

        // Limites del canvas
        newX = Math.max(0, Math.min(canvasWidth - PLAYER_SIZE, newX));
        newY = Math.max(0, Math.min(canvasHeight - PLAYER_SIZE, newY));

        // Colisión con obstáculos
        const collides = obstacles.some(o => 
            newX < o.x + o.width &&
            newX + PLAYER_SIZE > o.x &&
            newY < o.y + o.height &&
            newY + PLAYER_SIZE > o.y
        );

        if(!collides){
            p.x = newX;
            p.y = newY;
        }

        io.to(room).emit("updatePlayers", rooms[room]);
    });

    // Chat
    socket.on("sendMessage", msg => {
        let p = rooms[room][socket.id];
        if(!p) return;

        p.bubble = msg;
        io.to(room).emit("updatePlayers", rooms[room]);

        setTimeout(() => {
            if(rooms[room][socket.id]){
                rooms[room][socket.id].bubble = "";
                io.to(room).emit("updatePlayers", rooms[room]);
            }
        }, 5000);

        io.to(room).emit("receiveMessage", { id: socket.id, msg });
    });

    // Desconexión
    socket.on("disconnect", () => {
        delete rooms[room][socket.id];
        io.to(room).emit("updatePlayers", rooms[room]);
        console.log("🔴 Usuario desconectado:", socket.id);
    });
});

server.listen(3000, () => console.log("Servidor funcionando en http://localhost:3000"));
