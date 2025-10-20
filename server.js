const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Simpan pesan di memory (sementara)
let messages = {};

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/contacts', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'contacts.html'));
});

app.get('/chat', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'chat.html'));
});

// API untuk kirim pesan
app.post('/send', (req, res) => {
    const { from, to, message } = req.body;
    const chatId = [from, to].sort().join('_');
    
    if (!messages[chatId]) messages[chatId] = [];
    
    const messageData = {
        id: Date.now(),
        from,
        to, 
        message,
        time: new Date().toLocaleTimeString()
    };
    
    messages[chatId].push(messageData);
    console.log(`💬 ${from} -> ${to}: ${message}`);
    
    res.json({ success: true, message: messageData });
});

// API untuk ambil pesan
app.get('/messages', (req, res) => {
    const { from, to } = req.query;
    const chatId = [from, to].sort().join('_');
    
    res.json(messages[chatId] || []);
});

app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('💬 SIMPLE CHAT SERVER RUNNING!');
    console.log(`📍 http://localhost:${PORT}`);
    console.log('='.repeat(50));
});