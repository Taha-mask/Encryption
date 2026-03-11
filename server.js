const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// تقديم الملفات الثابتة من المجلد الحالي
app.use(express.static(path.join(__dirname)));

// الصفحة الرئيسية
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'chat.html'));
});

// تخزين الغرف والمستخدمين
const rooms = {};

// تخزين اللوج للداشبورد
const logHistory = [];
function addLog(icon, text) {
    const time = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const entry = { icon, text, time };
    logHistory.push(entry);
    if (logHistory.length > 200) logHistory.shift(); // أقصى 200 سجل
    console.log(`${icon} ${text}`);
    // إرسال اللوج لصفحة الأدمن
    io.to('admin-dashboard').emit('new-log', entry);
}

io.on('connection', (socket) => {

    // انضمام الأدمن للداشبورد
    socket.on('join-admin', () => {
        socket.join('admin-dashboard');
        // إرسال السجلات السابقة
        socket.emit('log-history', logHistory);
        // إرسال حالة الغرف الحالية
        socket.emit('rooms-update', getRoomsInfo());
    });

    addLog('✅', `مستخدم جديد اتصل: ${socket.id}`);

    // انضمام لغرفة
    socket.on('join-room', ({ username, roomId }) => {
        socket.join(roomId);
        socket.username = username;
        socket.roomId = roomId;

        if (!rooms[roomId]) rooms[roomId] = [];
        rooms[roomId].push({ id: socket.id, username });

        addLog('👤', `${username} انضم للغرفة: ${roomId}`);

        socket.to(roomId).emit('user-joined', { username });
        io.to(roomId).emit('room-users', {
            users: rooms[roomId].map(u => u.username),
            count: rooms[roomId].length
        });

        // تحديث الداشبورد
        io.to('admin-dashboard').emit('rooms-update', getRoomsInfo());
    });

    // إرسال رسالة مشفرة
    socket.on('send-message', (data) => {
        addLog('📨', `رسالة من ${data.sender} في الغرفة ${data.roomId} [${data.algorithm}] ➜ ${data.ciphertext}`);

        socket.to(data.roomId).emit('receive-message', {
            ciphertext: data.ciphertext,
            algorithm: data.algorithm,
            sender: data.sender,
            timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
        });
    });

    // مغادرة
    socket.on('disconnect', () => {
        if (socket.roomId && rooms[socket.roomId]) {
            rooms[socket.roomId] = rooms[socket.roomId].filter(u => u.id !== socket.id);

            socket.to(socket.roomId).emit('user-left', { username: socket.username });
            io.to(socket.roomId).emit('room-users', {
                users: rooms[socket.roomId].map(u => u.username),
                count: rooms[socket.roomId].length
            });

            if (rooms[socket.roomId].length === 0) delete rooms[socket.roomId];

            addLog('❌', `${socket.username || socket.id} غادر`);
            io.to('admin-dashboard').emit('rooms-update', getRoomsInfo());
        } else {
            addLog('❌', `مستخدم غادر: ${socket.id}`);
        }
    });
});

function getRoomsInfo() {
    const info = {};
    for (const [roomId, users] of Object.entries(rooms)) {
        info[roomId] = users.map(u => u.username);
    }
    return info;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 السيرفر يعمل على: http://localhost:${PORT}`);
    console.log(`📊 الداشبورد: http://localhost:${PORT}/admin.html`);
});
