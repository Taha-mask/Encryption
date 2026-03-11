// ============================================================
// Chat Client Logic (Socket.IO + Encryption)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // عناصر شاشة الانضمام
    const joinScreen = document.getElementById('joinScreen');
    const chatScreen = document.getElementById('chatScreen');
    const usernameInput = document.getElementById('usernameInput');
    const roomInput = document.getElementById('roomInput');
    const joinBtn = document.getElementById('joinBtn');

    // عناصر الشات
    const messagesArea = document.getElementById('messagesArea');
    const roomLabel = document.getElementById('roomLabel');
    const usersCount = document.getElementById('usersCount');
    const chatAlgorithm = document.getElementById('chatAlgorithm');
    const chatKey = document.getElementById('chatKey');
    const chatMessage = document.getElementById('chatMessage');
    const sendBtn = document.getElementById('sendBtn');

    // عناصر مودال فك التشفير
    const decryptModal = document.getElementById('decryptModal');
    const closeDecryptModal = document.getElementById('closeDecryptModal');
    const decryptAlgoLabel = document.getElementById('decryptAlgoLabel');
    const decryptCipherText = document.getElementById('decryptCipherText');
    const decryptKeyInput = document.getElementById('decryptKeyInput');
    const decryptBtn = document.getElementById('decryptBtn');
    const decryptResult = document.getElementById('decryptResult');
    const showDecryptSteps = document.getElementById('showDecryptSteps');
    const decryptStepsContainer = document.getElementById('decryptStepsContainer');

    let currentUser = '';
    let currentRoom = '';
    let pendingDecryptAlgo = '';
    let pendingDecryptCipher = '';

    // ==========================================
    // الانضمام للغرفة
    // ==========================================
    joinBtn.addEventListener('click', joinRoom);
    usernameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') roomInput.focus(); });
    roomInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') joinRoom(); });

    function joinRoom() {
        const username = usernameInput.value.trim();
        const roomId = roomInput.value.trim();
        if (!username || !roomId) {
            alert('يرجى إدخال اسمك ورقم الغرفة!');
            return;
        }
        currentUser = username;
        currentRoom = roomId;

        socket.emit('join-room', { username, roomId });

        joinScreen.classList.add('hidden');
        chatScreen.classList.remove('hidden');
        roomLabel.textContent = `الغرفة: ${roomId}`;

        addSystemMessage(`مرحباً ${username}! انضممت للغرفة ${roomId}`);
    }

    // ==========================================
    // إرسال رسالة
    // ==========================================
    sendBtn.addEventListener('click', sendMessage);
    chatMessage.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });

    function sendMessage() {
        const text = chatMessage.value.trim();
        const algo = chatAlgorithm.value;
        const key = chatKey.value;

        if (!text) return;
        if (!key) { alert('يرجى إدخال المفتاح السري!'); chatKey.focus(); return; }

        try {
            const resultObj = encryptText(algo, text, key);

            // إرسال الرسالة المشفرة للسيرفر
            socket.emit('send-message', {
                ciphertext: resultObj.result,
                algorithm: algo,
                roomId: currentRoom,
                sender: currentUser
            });

            // عرض الرسالة عند المرسل (نص أصلي + مشفر)
            addSentMessage(text, resultObj.result, algo);
            chatMessage.value = '';

        } catch (error) {
            alert('خطأ في التشفير: ' + error.message);
        }
    }

    // ==========================================
    // استقبال الأحداث من السيرفر
    // ==========================================
    socket.on('user-joined', ({ username }) => {
        addSystemMessage(`${username} انضم للغرفة 🟢`);
    });

    socket.on('user-left', ({ username }) => {
        addSystemMessage(`${username} غادر الغرفة 🔴`);
    });

    socket.on('room-users', ({ users, count }) => {
        usersCount.textContent = `👥 ${count} متصل`;
    });

    socket.on('receive-message', ({ ciphertext, algorithm, sender, timestamp }) => {
        addReceivedMessage(ciphertext, algorithm, sender, timestamp);
    });

    // ==========================================
    // بناء عناصر الرسائل
    // ==========================================
    function addSystemMessage(text) {
        const div = document.createElement('div');
        div.className = 'system-msg';
        div.textContent = text;
        messagesArea.appendChild(div);
        scrollToBottom();
    }

    function addSentMessage(plaintext, ciphertext, algorithm) {
        const time = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        const algoNames = getAlgoDisplayName(algorithm);

        const div = document.createElement('div');
        div.className = 'msg-bubble sent';
        div.innerHTML = `
            <span class="msg-sender">أنت</span>
            <div class="msg-text">${escapeHtml(plaintext)}</div>
            <div style="margin-top:8px;padding:8px;background:rgba(0,0,0,0.1);border-radius:8px;font-size:12px;color:#4A5D45;word-break:break-all;">
                🔒 المشفر: ${escapeHtml(ciphertext)}
            </div>
            <div class="msg-meta">
                <span class="msg-algo-tag">🔐 ${algoNames}</span>
                <span class="msg-time">${time}</span>
            </div>
        `;
        messagesArea.appendChild(div);
        scrollToBottom();
    }

    function addReceivedMessage(ciphertext, algorithm, sender, timestamp) {
        const algoNames = getAlgoDisplayName(algorithm);
        const msgId = 'msg-' + Date.now() + Math.random().toString(36).substr(2, 5);

        const div = document.createElement('div');
        div.className = 'msg-bubble received';
        div.id = msgId;
        div.innerHTML = `
            <span class="msg-sender">${escapeHtml(sender)}</span>
            <div class="msg-text" style="font-family:'Courier New',monospace;color:#ef233c;word-break:break-all;">${escapeHtml(ciphertext)}</div>
            <div class="msg-meta">
                <span class="msg-algo-tag">🔐 ${algoNames}</span>
                <span class="msg-time">${timestamp}</span>
            </div>
            <button class="decrypt-msg-btn" onclick="openDecryptModal('${algorithm}', '${escapeForAttr(ciphertext)}', '${msgId}')">🔓 فك التشفير</button>
        `;
        messagesArea.appendChild(div);
        scrollToBottom();
    }

    // ==========================================
    // مودال فك التشفير
    // ==========================================
    window.openDecryptModal = function (algo, ciphertext, msgId) {
        pendingDecryptAlgo = algo;
        pendingDecryptCipher = ciphertext;
        window.pendingMsgId = msgId;

        decryptAlgoLabel.textContent = `الخوارزمية المستخدمة: ${getAlgoDisplayName(algo)}`;
        decryptCipherText.textContent = ciphertext;
        decryptKeyInput.value = '';
        decryptResult.classList.add('hidden');
        decryptResult.textContent = '';
        showDecryptSteps.classList.add('hidden');
        decryptStepsContainer.classList.add('hidden');
        decryptStepsContainer.innerHTML = '';

        decryptModal.classList.remove('hidden');
        decryptKeyInput.focus();
    };

    closeDecryptModal.addEventListener('click', () => {
        decryptModal.classList.add('hidden');
    });

    decryptModal.addEventListener('click', (e) => {
        if (e.target === decryptModal) decryptModal.classList.add('hidden');
    });

    decryptKeyInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') decryptBtn.click();
    });

    decryptBtn.addEventListener('click', () => {
        const key = decryptKeyInput.value;
        if (!key) { alert('يرجى إدخال المفتاح!'); return; }

        try {
            const resultObj = decryptText(pendingDecryptAlgo, pendingDecryptCipher, key);

            decryptResult.textContent = resultObj.result;
            decryptResult.classList.remove('hidden');

            window.currentDecryptSteps = `<h3>📚 شرح فك التشفير</h3>` + resultObj.steps;
            showDecryptSteps.classList.remove('hidden');

            // إظهار النص المفكوك في الرسالة الأصلية
            const msgEl = document.getElementById(window.pendingMsgId);
            if (msgEl) {
                let existing = msgEl.querySelector('.msg-decrypted');
                if (!existing) {
                    const decDiv = document.createElement('div');
                    decDiv.className = 'msg-decrypted';
                    decDiv.textContent = '✅ ' + resultObj.result;
                    msgEl.appendChild(decDiv);
                }
            }

        } catch (error) {
            decryptResult.textContent = '❌ ' + error.message;
            decryptResult.classList.remove('hidden');
            decryptResult.style.borderColor = '#ef233c';
            decryptResult.style.color = '#ef233c';
        }
    });

    showDecryptSteps.addEventListener('click', () => {
        if (decryptStepsContainer.classList.contains('hidden')) {
            decryptStepsContainer.innerHTML = window.currentDecryptSteps || '';
            decryptStepsContainer.classList.remove('hidden');
            showDecryptSteps.textContent = '🙈 إخفاء الخطوات';
        } else {
            decryptStepsContainer.classList.add('hidden');
            showDecryptSteps.textContent = '💡 شرح الخطوات';
        }
    });

    // ==========================================
    // دوال مساعدة
    // ==========================================
    function scrollToBottom() {
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function getAlgoDisplayName(algo) {
        const names = {
            caesar: 'Caesar', multiplicative: 'Multiplicative', affine: 'Affine',
            vigenere: 'Vigenère', autokey: 'Autokey', playfair: 'Playfair', hill: 'Hill',
            railfence: 'Rail Fence', permutation: 'Permutation',
            aes: 'AES', des: 'DES',
            base64: 'Base64', md5: 'MD5', sha1: 'SHA-1', sha256: 'SHA-256', sha512: 'SHA-512'
        };
        return names[algo] || algo;
    }
});

function escapeForAttr(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '\\"');
}
