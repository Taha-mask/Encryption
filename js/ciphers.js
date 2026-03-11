// ============================================================
// Shared Cipher Functions (used by both main.js and chat.js)
// ============================================================

function mod(n, m) { return ((n % m) + m) % m; }

function modInverse(a, m) {
    a = mod(a, m);
    for (let x = 1; x < m; x++) {
        if ((a * x) % m === 1) return x;
    }
    throw new Error(`لا يوجد معكوس ضربي لـ ${a} mod ${m}`);
}

function buildStepHTML(origChar, newChar, explanation) {
    let oldDisplay = origChar === ' ' ? '␣' : (origChar === '\n' ? '↵' : origChar);
    let newDisplay = newChar === ' ' ? '␣' : (newChar === '\n' ? '↵' : newChar);
    return `<div class="step-item">
        <span class="step-char">${oldDisplay}</span>
        <span class="step-arrow">➔</span>
        <span class="step-char new">${newDisplay}</span>
        <span class="step-info">${explanation}</span>
    </div>`;
}

// ===================== CAESAR =====================
function caesarCipherSteps(text, key, isDecrypt) {
    if (isNaN(key)) throw new Error('مفتاح قيصر يجب أن يكون رقماً');
    let originalKey = key;
    if (isDecrypt) key = -key;
    let result = '', steps = `<p class="step-desc-main"><strong>C = (P + K) mod 26</strong> | K=${originalKey}</p>`;
    for (let i = 0; i < text.length; i++) {
        let cc = text.charCodeAt(i), o = text[i], n = o, ex = 'لا يتغير';
        if (cc >= 97 && cc <= 122) { let p = cc - 97, c = mod(p + key, 26); n = String.fromCharCode(97 + c); ex = `(${p}${isDecrypt ? '-' : '+'}${originalKey}) mod 26=${c}`; }
        else if (cc >= 65 && cc <= 90) { let p = cc - 65, c = mod(p + key, 26); n = String.fromCharCode(65 + c); ex = `(${p}${isDecrypt ? '-' : '+'}${originalKey}) mod 26=${c}`; }
        result += n; steps += buildStepHTML(o, n, ex);
    }
    return { result, steps };
}

// ===================== MULTIPLICATIVE =====================
function multiplicativeCipherSteps(text, key, isDecrypt) {
    if (isNaN(key)) throw new Error('المفتاح يجب أن يكون رقماً');
    let inv = isDecrypt ? modInverse(key, 26) : key;
    let result = '', steps = `<p class="step-desc-main"><strong>C = (P × K) mod 26</strong> | K=${key}${isDecrypt ? ' | K⁻¹=' + inv : ''}</p>`;
    for (let i = 0; i < text.length; i++) {
        let cc = text.charCodeAt(i), o = text[i], n = o, ex = 'لا يتغير';
        let useK = isDecrypt ? inv : key;
        if (cc >= 97 && cc <= 122) { let p = cc - 97, c = mod(useK * p, 26); n = String.fromCharCode(97 + c); ex = `(${p}×${useK}) mod 26=${c}`; }
        else if (cc >= 65 && cc <= 90) { let p = cc - 65, c = mod(useK * p, 26); n = String.fromCharCode(65 + c); ex = `(${p}×${useK}) mod 26=${c}`; }
        result += n; steps += buildStepHTML(o, n, ex);
    }
    return { result, steps };
}

// ===================== AFFINE =====================
function affineCipherSteps(text, keyStr, isDecrypt) {
    let parts = keyStr.split(',').map(s => parseInt(s.trim()));
    if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) throw new Error('المفتاح: رقمين بفاصلة (مثل 5,8)');
    let a = parts[0], b = parts[1], aInv = isDecrypt ? modInverse(a, 26) : a;
    let result = '', steps = `<p class="step-desc-main"><strong>C = (a×P + b) mod 26</strong> | a=${a}, b=${b}${isDecrypt ? ' | a⁻¹=' + aInv : ''}</p>`;
    for (let i = 0; i < text.length; i++) {
        let cc = text.charCodeAt(i), o = text[i], n = o, ex = 'لا يتغير';
        if (cc >= 97 && cc <= 122) { let p = cc - 97, c = isDecrypt ? mod(aInv * (p - b), 26) : mod(a * p + b, 26); n = String.fromCharCode(97 + c); ex = isDecrypt ? `${aInv}×(${p}-${b}) mod 26=${c}` : `(${a}×${p}+${b}) mod 26=${c}`; }
        else if (cc >= 65 && cc <= 90) { let p = cc - 65, c = isDecrypt ? mod(aInv * (p - b), 26) : mod(a * p + b, 26); n = String.fromCharCode(65 + c); ex = isDecrypt ? `${aInv}×(${p}-${b}) mod 26=${c}` : `(${a}×${p}+${b}) mod 26=${c}`; }
        result += n; steps += buildStepHTML(o, n, ex);
    }
    return { result, steps };
}

// ===================== VIGENÈRE =====================
function vigenereCipherSteps(text, key, isDecrypt) {
    let ck = key.toLowerCase().replace(/[^a-z]/g, '');
    if (!ck.length) throw new Error('المفتاح يجب أن يحتوي على حروف إنجليزية');
    let result = '', j = 0, steps = `<p class="step-desc-main"><strong>Vigenère:</strong> المفتاح: <strong>${ck}</strong></p>`;
    for (let i = 0; i < text.length; i++) {
        let cc = text.charCodeAt(i), o = text[i], n = o, ex = 'لا يتأثر';
        let kc = ck[j % ck.length], sh = kc.charCodeAt(0) - 97;
        if (isDecrypt) sh = -sh;
        if (cc >= 97 && cc <= 122) { let p = cc - 97, c = mod(p + sh, 26); n = String.fromCharCode(97 + c); ex = `مفتاح(${kc})=${Math.abs(sh)} → ${c}`; j++; }
        else if (cc >= 65 && cc <= 90) { let p = cc - 65, c = mod(p + sh, 26); n = String.fromCharCode(65 + c); ex = `مفتاح(${kc})=${Math.abs(sh)} → ${c}`; j++; }
        result += n; steps += buildStepHTML(o, n, ex);
    }
    return { result, steps };
}

// ===================== AUTOKEY =====================
function autokeyCipherSteps(text, key, isDecrypt) {
    let ck = key.toLowerCase().replace(/[^a-z]/g, '');
    if (!ck.length) throw new Error('المفتاح يجب أن يحتوي على حروف إنجليزية');
    let fullKey = ck, result = '', j = 0;
    let steps = `<p class="step-desc-main"><strong>Autokey:</strong> المفتاح ثم يُكمل بالنص الأصلي | بداية: <strong>${ck}</strong></p>`;
    for (let i = 0; i < text.length; i++) {
        let cc = text.charCodeAt(i), o = text[i], n = o, ex = 'لا يتأثر';
        if ((cc >= 97 && cc <= 122) || (cc >= 65 && cc <= 90)) {
            let isL = cc >= 97, p = isL ? cc - 97 : cc - 65, kc = fullKey[j], sh = kc.charCodeAt(0) - 97, c;
            if (isDecrypt) { c = mod(p - sh, 26); fullKey += String.fromCharCode(97 + c); }
            else { c = mod(p + sh, 26); fullKey += String.fromCharCode(97 + p); }
            n = String.fromCharCode((isL ? 97 : 65) + c); ex = `key[${j}]=${kc}(${sh}) → ${c}`; j++;
        }
        result += n; steps += buildStepHTML(o, n, ex);
    }
    return { result, steps };
}

// ===================== PLAYFAIR =====================
function playfairCipherSteps(text, key, isDecrypt) {
    key = key.toLowerCase().replace(/[^a-z]/g, '').replace(/j/g, 'i');
    let cleaned = text.toLowerCase().replace(/[^a-z]/g, '').replace(/j/g, 'i');
    if (!cleaned.length) throw new Error('النص يجب أن يحتوي على حروف إنجليزية');
    let seen = new Set(), matrix = [];
    for (let ch of (key + 'abcdefghiklmnopqrstuvwxyz')) { if (!seen.has(ch)) { seen.add(ch); matrix.push(ch); } }
    function getPos(ch) { let idx = matrix.indexOf(ch); return [Math.floor(idx / 5), idx % 5]; }
    let pairs = [], i = 0;
    while (i < cleaned.length) { let a = cleaned[i], b = (i + 1 < cleaned.length) ? cleaned[i + 1] : 'x'; if (a === b) { b = 'x'; i++; } else { i += 2; } pairs.push([a, b]); }
    let result = '';
    let steps = `<p class="step-desc-main"><strong>Playfair 5×5:</strong><br><code style="color:#00b4d8;letter-spacing:3px;line-height:1.6;">${matrix.slice(0, 5).join(' ')}<br>${matrix.slice(5, 10).join(' ')}<br>${matrix.slice(10, 15).join(' ')}<br>${matrix.slice(15, 20).join(' ')}<br>${matrix.slice(20, 25).join(' ')}</code></p>`;
    for (let pair of pairs) {
        let [r1, c1] = getPos(pair[0]), [r2, c2] = getPos(pair[1]), e1, e2, rule;
        if (r1 === r2) { e1 = matrix[r1 * 5 + mod(isDecrypt ? c1 - 1 : c1 + 1, 5)]; e2 = matrix[r2 * 5 + mod(isDecrypt ? c2 - 1 : c2 + 1, 5)]; rule = 'نفس الصف'; }
        else if (c1 === c2) { e1 = matrix[mod(isDecrypt ? r1 - 1 : r1 + 1, 5) * 5 + c1]; e2 = matrix[mod(isDecrypt ? r2 - 1 : r2 + 1, 5) * 5 + c2]; rule = 'نفس العمود'; }
        else { e1 = matrix[r1 * 5 + c2]; e2 = matrix[r2 * 5 + c1]; rule = 'مستطيل'; }
        result += e1 + e2;
        steps += `<div class="step-item"><span class="step-char">${pair[0]}</span><span class="step-char" style="margin-right:-8px;">${pair[1]}</span><span class="step-arrow">➔</span><span class="step-char new">${e1}</span><span class="step-char new" style="margin-right:-8px;">${e2}</span><span class="step-info">${rule}</span></div>`;
    }
    return { result, steps };
}

// ===================== HILL =====================
function hillCipherSteps(text, keyStr, isDecrypt) {
    let nums = keyStr.split(',').map(s => parseInt(s.trim()));
    if (nums.length !== 4 || nums.some(isNaN)) throw new Error('المفتاح: 4 أرقام (مثل 6,24,1,13)');
    let [a, b, c, d] = nums, det = mod(a * d - b * c, 26), detInv;
    try { detInv = modInverse(det, 26); } catch (e) { throw new Error('المصفوفة غير قابلة للانعكاس'); }
    let iA = mod(detInv * d, 26), iB = mod(detInv * (-b), 26), iC = mod(detInv * (-c), 26), iD = mod(detInv * a, 26);
    let cleaned = text.toLowerCase().replace(/[^a-z]/g, '');
    if (cleaned.length % 2 !== 0) cleaned += 'x';
    let useM = isDecrypt ? [iA, iB, iC, iD] : [a, b, c, d];
    let result = '', steps = `<p class="step-desc-main"><strong>Hill 2×2:</strong> [${a},${b}][${c},${d}]${isDecrypt ? ' | معكوسة: [' + iA + ',' + iB + '][' + iC + ',' + iD + ']' : ''}</p>`;
    for (let i = 0; i < cleaned.length; i += 2) {
        let p1 = cleaned.charCodeAt(i) - 97, p2 = cleaned.charCodeAt(i + 1) - 97;
        let c1 = mod(useM[0] * p1 + useM[1] * p2, 26), c2 = mod(useM[2] * p1 + useM[3] * p2, 26);
        let ch1 = String.fromCharCode(97 + c1), ch2 = String.fromCharCode(97 + c2);
        result += ch1 + ch2;
        steps += `<div class="step-item"><span class="step-char">${cleaned[i]}</span><span class="step-char" style="margin-right:-8px;">${cleaned[i + 1]}</span><span class="step-arrow">➔</span><span class="step-char new">${ch1}</span><span class="step-char new" style="margin-right:-8px;">${ch2}</span><span class="step-info">[${useM[0]}×${p1}+${useM[1]}×${p2}]=${c1}, [${useM[2]}×${p1}+${useM[3]}×${p2}]=${c2}</span></div>`;
    }
    return { result, steps };
}

// ===================== RAIL FENCE =====================
function railFenceCipherSteps(text, rails, isDecrypt) {
    if (isNaN(rails) || rails < 2) throw new Error('عدد السكك يجب أن يكون 2 أو أكثر');
    let result = '', steps = `<p class="step-desc-main"><strong>Rail Fence:</strong> ${rails} سكك</p>`;
    if (!isDecrypt) {
        let fence = Array.from({ length: rails }, () => []), rail = 0, dir = 1;
        for (let i = 0; i < text.length; i++) { fence[rail].push(text[i]); if (rail === 0) dir = 1; if (rail === rails - 1) dir = -1; rail += dir; }
        steps += `<div class="step-item" style="display:block;text-align:left;direction:ltr;font-family:monospace;">`;
        for (let r = 0; r < rails; r++) { let s = '', cr = 0, cd = 1; for (let i = 0; i < text.length; i++) { if (cr === r) s += `<span style="color:${r === 0 ? '#ef233c' : r === rails - 1 ? '#00b4d8' : '#ffd60a'}">${text[i]}</span>`; else s += '<span style="color:#555;">·</span>'; if (cr === 0) cd = 1; if (cr === rails - 1) cd = -1; cr += cd; } steps += `Rail ${r + 1}: ${s}<br>`; }
        steps += `</div>`;
        for (let r = 0; r < rails; r++) result += fence[r].join('');
    } else {
        let len = text.length, pattern = [], rail = 0, dir = 1;
        for (let i = 0; i < len; i++) { pattern.push(rail); if (rail === 0) dir = 1; if (rail === rails - 1) dir = -1; rail += dir; }
        let rLens = new Array(rails).fill(0); for (let r of pattern) rLens[r]++;
        let rStarts = [], idx = 0; for (let r = 0; r < rails; r++) { rStarts.push(idx); idx += rLens[r]; }
        let rPos = [...rStarts], decoded = new Array(len);
        for (let i = 0; i < len; i++) { let r = pattern[i]; decoded[i] = text[rPos[r]]; rPos[r]++; }
        result = decoded.join('');
        steps += `<div class="step-item" style="display:block;text-align:right;"><p style="color:#cbd4d8;">توزيع الأحرف على السكك ثم قراءتها بالنمط الزجزاجي.</p></div>`;
    }
    return { result, steps };
}

// ===================== PERMUTATION =====================
function permutationCipherSteps(text, keyStr, isDecrypt) {
    let perm = keyStr.split(',').map(s => parseInt(s.trim())), n = perm.length;
    if (perm.some(isNaN) || n < 2) throw new Error('ترتيب التبديل: أرقام بفاصلة (مثل 3,1,4,2)');
    let sorted = [...perm].sort((a, b) => a - b); for (let i = 0; i < n; i++) if (sorted[i] !== i + 1) throw new Error('يجب أن يحتوي على 1 إلى ' + n);
    let invP = new Array(n); for (let i = 0; i < n; i++) invP[perm[i] - 1] = i + 1;
    let useP = isDecrypt ? invP : perm, padded = text;
    while (padded.length % n !== 0) padded += ' ';
    let result = '', steps = `<p class="step-desc-main"><strong>Permutation:</strong> [${perm.join(',')}]${isDecrypt ? ' | عكسي: [' + invP.join(',') + ']' : ''}</p>`;
    for (let i = 0; i < padded.length; i += n) {
        let block = padded.substring(i, i + n), nb = new Array(n);
        for (let j = 0; j < n; j++) nb[useP[j] - 1] = block[j];
        let pb = nb.join(''); result += pb;
        steps += `<div class="step-item" style="display:block;"><div style="display:flex;align-items:center;gap:8px;">${block.split('').map((ch, idx) => `<span class="step-char">${ch === ' ' ? '␣' : ch}</span>`).join('')}<span class="step-arrow">➔</span>${pb.split('').map(ch => `<span class="step-char new">${ch === ' ' ? '␣' : ch}</span>`).join('')}</div></div>`;
    }
    return { result: result.trimEnd(), steps };
}

// ===================== AES & DES =====================
function advancedCipherSteps(algo, text, key, isDecrypt) {
    let result = '';
    if (isDecrypt) {
        const bytes = algo === 'aes' ? CryptoJS.AES.decrypt(text, key) : CryptoJS.DES.decrypt(text, key);
        result = bytes.toString(CryptoJS.enc.Utf8);
        if (!result) throw new Error('المفتاح أو النص غير صحيح');
    } else {
        result = algo === 'aes' ? CryptoJS.AES.encrypt(text, key).toString() : CryptoJS.DES.encrypt(text, key).toString();
    }
    let steps = `<p class="step-desc-main"><strong>${algo.toUpperCase()}</strong> خوارزمية متقدمة تعمل على البتات (Bits) بجولات رياضية معقدة.</p>
        <div class="step-item" style="display:block;text-align:right;"><ol style="margin-right:20px;color:#cbd4d8;line-height:1.8;"><li>تحويل النص والمفتاح إلى بتات</li><li>تقسيم البيانات إلى بلوكات</li><li>تمرير عبر جولات رياضية (Rounds)</li><li>النتيجة مرتبطة بالمفتاح السري فقط</li></ol></div>`;
    return { result, steps };
}

// ===================== BASE64 =====================
function base64Steps(text, isDecrypt) {
    let result = '';
    try { result = isDecrypt ? decodeURIComponent(escape(window.atob(text))) : window.btoa(unescape(encodeURIComponent(text))); }
    catch (e) { throw new Error('النص غير صالح لعملية Base64'); }
    let steps = `<p class="step-desc-main"><strong>Base64:</strong> ترميز بدون مفتاح. تحويل كل 3 بايتس إلى 4 رموز.</p>`;
    return { result, steps };
}

// ===================== HASHING =====================
function hashSteps(algo, text) {
    let result = '';
    switch (algo) {
        case 'md5': result = CryptoJS.MD5(text).toString(); break;
        case 'sha1': result = CryptoJS.SHA1(text).toString(); break;
        case 'sha256': result = CryptoJS.SHA256(text).toString(); break;
        case 'sha512': result = CryptoJS.SHA512(text).toString(); break;
    }
    let steps = `<p class="step-desc-main"><strong>${algo.toUpperCase()}</strong> تجزئة في اتجاه واحد فقط. لا يمكن فك التشفير.</p>`;
    return { result, steps };
}

// ===================== DISPATCHER =====================
function encryptText(algo, text, key) {
    switch (algo) {
        case 'caesar': return caesarCipherSteps(text, parseInt(key), false);
        case 'multiplicative': return multiplicativeCipherSteps(text, parseInt(key), false);
        case 'affine': return affineCipherSteps(text, key, false);
        case 'vigenere': return vigenereCipherSteps(text, key, false);
        case 'autokey': return autokeyCipherSteps(text, key, false);
        case 'playfair': return playfairCipherSteps(text, key, false);
        case 'hill': return hillCipherSteps(text, key, false);
        case 'railfence': return railFenceCipherSteps(text, parseInt(key), false);
        case 'permutation': return permutationCipherSteps(text, key, false);
        case 'aes': case 'des': return advancedCipherSteps(algo, text, key, false);
        case 'base64': return base64Steps(text, false);
        case 'md5': case 'sha1': case 'sha256': case 'sha512': return hashSteps(algo, text);
        default: throw new Error('خوارزمية غير مدعومة');
    }
}

function decryptText(algo, ciphertext, key) {
    switch (algo) {
        case 'caesar': return caesarCipherSteps(ciphertext, parseInt(key), true);
        case 'multiplicative': return multiplicativeCipherSteps(ciphertext, parseInt(key), true);
        case 'affine': return affineCipherSteps(ciphertext, key, true);
        case 'vigenere': return vigenereCipherSteps(ciphertext, key, true);
        case 'autokey': return autokeyCipherSteps(ciphertext, key, true);
        case 'playfair': return playfairCipherSteps(ciphertext, key, true);
        case 'hill': return hillCipherSteps(ciphertext, key, true);
        case 'railfence': return railFenceCipherSteps(ciphertext, parseInt(key), true);
        case 'permutation': return permutationCipherSteps(ciphertext, key, true);
        case 'aes': case 'des': return advancedCipherSteps(algo, ciphertext, key, true);
        case 'base64': return base64Steps(ciphertext, true);
        default: throw new Error('لا يمكن فك تشفير هذه الخوارزمية');
    }
}
