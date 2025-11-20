const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, "..", "public")));

// Evento para cuando un usuario se conecta
io.on("connection", socket => {
    console.log("🟢 Usuario conectado:", socket.id);

    // Enviar mensaje global
    socket.on("sendMessage", msg => {
        io.emit("receiveMessage", { id: socket.id, msg });
    });

    // Cuando se desconecta
    socket.on("disconnect", () => {
        console.log("🔴 Usuario desconectado:", socket.id);
    });
});

// Iniciar servidor
server.listen(3000, () => {
    console.log("Servidor funcionando en http://localhost:3000");
});
