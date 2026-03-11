// ننتظر حتى يتم تحميل محتوى الصفحة بالكامل
document.addEventListener('DOMContentLoaded', () => {
    // جلب العناصر
    const algorithmSelect = document.getElementById('algorithm');
    const modeRadios = document.getElementsByName('mode');
    const decryptRadio = document.getElementById('decryptRadio');
    const plaintextInput = document.getElementById('plaintext');
    const keyInput = document.getElementById('key');
    const submitBtn = document.getElementById('submit');
    const ciphertextDisplay = document.getElementById('ciphertext');
    const copyBtn = document.getElementById('copyBtn');
    const showStepsBtn = document.getElementById('showStepsBtn');
    const stepsModalOverlay = document.getElementById('stepsModalOverlay');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const stepsContainer = document.getElementById('stepsContainer');

    // قائمة الخوارزميات التي لا تحتاج إلى مفتاح
    const noKeyAlgos = ['base64', 'md5', 'sha1', 'sha256', 'sha512'];
    const hashAlgos = ['md5', 'sha1', 'sha256', 'sha512'];
    
    // متغير لتخزين خطوات الشرح الحالية
    let currentStepsHTML = '';

    // تحديث الواجهة عند تغيير الخوارزمية
    algorithmSelect.addEventListener('change', () => {
        const algo = algorithmSelect.value;
        
        if (noKeyAlgos.includes(algo)) {
            keyInput.classList.add('hidden');
        } else {
            keyInput.classList.remove('hidden');
        }

        // تعيين placeholder مناسب لكل خوارزمية
        switch(algo) {
            case 'caesar': keyInput.placeholder = 'أدخل المفتاح (رقم مثل 3)'; break;
            case 'multiplicative': keyInput.placeholder = 'أدخل المفتاح (رقم فردي مثل 3, 5, 7)'; break;
            case 'affine': keyInput.placeholder = 'أدخل المفتاح (رقمين مثل 5,8)'; break;
            case 'vigenere': case 'autokey': keyInput.placeholder = 'أدخل المفتاح (كلمة مثل key)'; break;
            case 'playfair': keyInput.placeholder = 'أدخل المفتاح (كلمة مثل monarchy)'; break;
            case 'hill': keyInput.placeholder = 'أدخل المفتاح (4 أرقام مثل 6,24,1,13)'; break;
            case 'railfence': keyInput.placeholder = 'أدخل عدد السكك (رقم مثل 3)'; keyInput.classList.remove('hidden'); break;
            case 'permutation': keyInput.placeholder = 'أدخل ترتيب التبديل (مثل 3,1,4,2)'; break;
            case 'aes': case 'des': keyInput.placeholder = 'أدخل المفتاح السري'; break;
            default: keyInput.placeholder = 'أدخل المفتاح هنا (Enter key)';
        }

        if (hashAlgos.includes(algo)) {
            decryptRadio.disabled = true;
            if (decryptRadio.checked) {
                modeRadios[0].checked = true;
            }
        } else {
            decryptRadio.disabled = false;
        }

        hideResultsAndSteps();
    });

    plaintextInput.addEventListener('input', hideResultsAndSteps);
    keyInput.addEventListener('input', hideResultsAndSteps);
    modeRadios.forEach(radio => radio.addEventListener('change', hideResultsAndSteps));

    function hideResultsAndSteps() {
        copyBtn.classList.add('hidden');
        showStepsBtn.classList.add('hidden');
        stepsModalOverlay.classList.add('hidden');
        stepsContainer.innerHTML = '';
        ciphertextDisplay.textContent = 'النتيجة ستظهر هنا...';
        ciphertextDisplay.style.color = '#4A5D45';
        currentStepsHTML = '';
    }

    // زر النسخ
    copyBtn.addEventListener('click', () => {
        const textToCopy = ciphertextDisplay.textContent;
        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = '✅ تم النسخ';
            setTimeout(() => { copyBtn.textContent = originalText; }, 2000);
        }).catch(err => { alert('فشل نسخ النص: ' + err); });
    });

    // زر إظهار المودال التعليمي
    showStepsBtn.addEventListener('click', () => {
        stepsContainer.innerHTML = currentStepsHTML;
        stepsModalOverlay.classList.remove('hidden');
    });

    closeModalBtn.addEventListener('click', () => { stepsModalOverlay.classList.add('hidden'); });
    stepsModalOverlay.addEventListener('click', (e) => {
        if (e.target === stepsModalOverlay) stepsModalOverlay.classList.add('hidden');
    });

    // زر التنفيذ
    submitBtn.addEventListener('click', async () => {
        const text = plaintextInput.value;
        const key = keyInput.value;
        const algo = algorithmSelect.value;
        const algoName = algorithmSelect.options[algorithmSelect.selectedIndex].text;
        
        let isDecrypt = false;
        for (const radio of modeRadios) {
            if (radio.checked && radio.value === 'decrypt') { isDecrypt = true; break; }
        }

        hideResultsAndSteps();

        if (!text) {
            ciphertextDisplay.textContent = 'يرجى إدخال النص أولاً!';
            ciphertextDisplay.style.color = '#991b1b'; 
            return;
        }

        let resultObj = { result: '', steps: '' };

        try {
            switch (algo) {
                // أحادية الأبجدية
                case 'caesar':
                    if (!key) throw new Error('يرجى إدخال المفتاح (رقم)');
                    resultObj = caesarCipherSteps(text, parseInt(key), isDecrypt);
                    break;
                case 'multiplicative':
                    if (!key) throw new Error('يرجى إدخال المفتاح (رقم)');
                    resultObj = multiplicativeCipherSteps(text, parseInt(key), isDecrypt);
                    break;
                case 'affine':
                    if (!key) throw new Error('يرجى إدخال المفتاح (رقمين مفصولين بفاصلة مثل 5,8)');
                    resultObj = affineCipherSteps(text, key, isDecrypt);
                    break;

                // متعددة الأبجدية
                case 'vigenere':
                    if (!key) throw new Error('يرجى إدخال المفتاح (كلمة)');
                    resultObj = vigenereCipherSteps(text, key, isDecrypt);
                    break;
                case 'autokey':
                    if (!key) throw new Error('يرجى إدخال المفتاح (كلمة)');
                    resultObj = autokeyCipherSteps(text, key, isDecrypt);
                    break;
                case 'playfair':
                    if (!key) throw new Error('يرجى إدخال المفتاح (كلمة)');
                    resultObj = playfairCipherSteps(text, key, isDecrypt);
                    break;
                case 'hill':
                    if (!key) throw new Error('يرجى إدخال المفتاح (4 أرقام مفصولة بفاصلة)');
                    resultObj = hillCipherSteps(text, key, isDecrypt);
                    break;

                // التبديل
                case 'railfence':
                    if (!key) throw new Error('يرجى إدخال عدد السكك (رقم)');
                    resultObj = railFenceCipherSteps(text, parseInt(key), isDecrypt);
                    break;
                case 'permutation':
                    if (!key) throw new Error('يرجى إدخال ترتيب التبديل (مثل 3,1,4,2)');
                    resultObj = permutationCipherSteps(text, key, isDecrypt);
                    break;

                // حديثة
                case 'aes': case 'des':
                    if (!key) throw new Error(`يرجى إدخال مفتاح سري لخوارزمية ${algo.toUpperCase()}`);
                    resultObj = advancedCipherSteps(algo, text, key, isDecrypt, algoName);
                    break;

                // ترميز وتجزئة
                case 'base64':
                    resultObj = base64Steps(text, isDecrypt);
                    break;
                case 'md5': case 'sha1': case 'sha256': case 'sha512':
                    resultObj = hashSteps(algo, text, algoName);
                    break;
                    
                default:
                    throw new Error('خوارزمية غير مدعومة');
            }
            
            ciphertextDisplay.textContent = resultObj.result;
            currentStepsHTML = `<h3>📚 شرح الخطوات: ${algoName}</h3>` + resultObj.steps;
            
            if(resultObj.result) {
                copyBtn.classList.remove('hidden');
                showStepsBtn.classList.remove('hidden');
            }
        } catch (error) {
            ciphertextDisplay.textContent = error.message;
            ciphertextDisplay.style.color = '#991b1b';
        }
    });

    // ضبط الواجهة عند التحميل
    algorithmSelect.dispatchEvent(new Event('change'));
});


// ============================================================
// HELPER FUNCTIONS
// ============================================================

function mod(n, m) { return ((n % m) + m) % m; }

// Extended Euclidean Algorithm for modular inverse
function modInverse(a, m) {
    a = mod(a, m);
    for (let x = 1; x < m; x++) {
        if ((a * x) % m === 1) return x;
    }
    throw new Error(`لا يوجد معكوس ضربي لـ ${a} mod ${m}. المفتاح يجب أن يكون أولي مع 26`);
}

function buildStepHTML(origChar, newChar, explanation) {
    let oldDisplay = origChar === ' ' ? '␣' : (origChar === '\n' ? '↵' : origChar);
    let newDisplay = newChar === ' ' ? '␣' : (newChar === '\n' ? '↵' : newChar);
    return `
        <div class="step-item">
            <span class="step-char">${oldDisplay}</span>
            <span class="step-arrow">➔</span>
            <span class="step-char new">${newDisplay}</span>
            <span class="step-info">${explanation}</span>
        </div>`;
}


// ============================================================
// 1. CAESAR CIPHER (التشفرة الجمعية / Additive)
// ============================================================
function caesarCipherSteps(text, key, isDecrypt) {
    if (isNaN(key)) throw new Error('مفتاح قيصر يجب أن يكون رقماً');
    let originalKey = key;
    if (isDecrypt) key = -key;

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>المعادلة:</strong> C = (P + K) mod 26<br>
        مفتاح الإزاحة: <strong>${originalKey}</strong> | الاتجاه: <strong>${isDecrypt ? 'فك تشفير (P = (C - K) mod 26)' : 'تشفير (C = (P + K) mod 26)'}</strong>
    </p>`;

    for (let i = 0; i < text.length; i++) {
        let charCode = text.charCodeAt(i);
        let origChar = text[i];
        let newChar = origChar;
        let explanation = 'رمز أو مسافة (لا يتغير)';

        if (charCode >= 97 && charCode <= 122) {
            let p = charCode - 97;
            let c = mod(p + key, 26);
            newChar = String.fromCharCode(97 + c);
            explanation = `(${p} ${isDecrypt?'-':'+'} ${originalKey}) mod 26 = ${c}`;
        } else if (charCode >= 65 && charCode <= 90) {
            let p = charCode - 65;
            let c = mod(p + key, 26);
            newChar = String.fromCharCode(65 + c);
            explanation = `(${p} ${isDecrypt?'-':'+'} ${originalKey}) mod 26 = ${c}`;
        }
        result += newChar;
        steps += buildStepHTML(origChar, newChar, explanation);
    }
    return { result, steps };
}


// ============================================================
// 2. MULTIPLICATIVE CIPHER (التشفرة الضربية)
// ============================================================
function multiplicativeCipherSteps(text, key, isDecrypt) {
    if (isNaN(key)) throw new Error('المفتاح يجب أن يكون رقماً');
    let inverseKey = isDecrypt ? modInverse(key, 26) : key;

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>المعادلة:</strong> C = (P × K) mod 26<br>
        المفتاح: <strong>${key}</strong>${isDecrypt ? ` | المعكوس الضربي: <strong>${inverseKey}</strong> (P = (C × K⁻¹) mod 26)` : ''}
    </p>`;

    for (let i = 0; i < text.length; i++) {
        let charCode = text.charCodeAt(i);
        let origChar = text[i];
        let newChar = origChar;
        let explanation = 'رمز أو مسافة (لا يتغير)';

        if (charCode >= 97 && charCode <= 122) {
            let p = charCode - 97;
            let c = mod((isDecrypt ? inverseKey : key) * p, 26);
            newChar = String.fromCharCode(97 + c);
            explanation = `(${p} × ${isDecrypt ? inverseKey : key}) mod 26 = ${c}`;
        } else if (charCode >= 65 && charCode <= 90) {
            let p = charCode - 65;
            let c = mod((isDecrypt ? inverseKey : key) * p, 26);
            newChar = String.fromCharCode(65 + c);
            explanation = `(${p} × ${isDecrypt ? inverseKey : key}) mod 26 = ${c}`;
        }
        result += newChar;
        steps += buildStepHTML(origChar, newChar, explanation);
    }
    return { result, steps };
}


// ============================================================
// 3. AFFINE CIPHER (تشفرة أفين)
// ============================================================
function affineCipherSteps(text, keyStr, isDecrypt) {
    let parts = keyStr.split(',').map(s => parseInt(s.trim()));
    if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) {
        throw new Error('المفتاح يجب أن يكون رقمين مفصولين بفاصلة (مثل 5,8)');
    }
    let a = parts[0], b = parts[1];
    let aInv = isDecrypt ? modInverse(a, 26) : a;

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>المعادلة:</strong> C = (a × P + b) mod 26<br>
        a = <strong>${a}</strong>, b = <strong>${b}</strong>${isDecrypt ? ` | a⁻¹ = <strong>${aInv}</strong> (P = a⁻¹(C - b) mod 26)` : ''}
    </p>`;

    for (let i = 0; i < text.length; i++) {
        let charCode = text.charCodeAt(i);
        let origChar = text[i];
        let newChar = origChar;
        let explanation = 'رمز أو مسافة (لا يتغير)';

        if (charCode >= 97 && charCode <= 122) {
            let p = charCode - 97;
            let c;
            if (isDecrypt) { c = mod(aInv * (p - b), 26); } 
            else { c = mod(a * p + b, 26); }
            newChar = String.fromCharCode(97 + c);
            explanation = isDecrypt ? `${aInv} × (${p} - ${b}) mod 26 = ${c}` : `(${a} × ${p} + ${b}) mod 26 = ${c}`;
        } else if (charCode >= 65 && charCode <= 90) {
            let p = charCode - 65;
            let c;
            if (isDecrypt) { c = mod(aInv * (p - b), 26); } 
            else { c = mod(a * p + b, 26); }
            newChar = String.fromCharCode(65 + c);
            explanation = isDecrypt ? `${aInv} × (${p} - ${b}) mod 26 = ${c}` : `(${a} × ${p} + ${b}) mod 26 = ${c}`;
        }
        result += newChar;
        steps += buildStepHTML(origChar, newChar, explanation);
    }
    return { result, steps };
}


// ============================================================
// 4. VIGENÈRE CIPHER (تشفرة فيجينير)
// ============================================================
function vigenereCipherSteps(text, key, isDecrypt) {
    let cleanKey = key.toLowerCase().replace(/[^a-z]/g, ''); 
    if (cleanKey.length === 0) throw new Error('المفتاح يجب أن يحتوي على حروف إنجليزية');

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>المعادلة:</strong> C = (P + K) mod 26 لكل حرف مع مفتاح مختلف<br>
        المفتاح: <strong>${cleanKey}</strong> (يتم تكراره على طول النص)
    </p>`;
    let j = 0;

    for (let i = 0; i < text.length; i++) {
        let charCode = text.charCodeAt(i);
        let origChar = text[i];
        let newChar = origChar;
        let keyChar = cleanKey[j % cleanKey.length];
        let shift = keyChar.charCodeAt(0) - 97;
        if (isDecrypt) shift = -shift;
        let explanation = 'رمز أو مسافة (لا يتأثر)';

        if (charCode >= 97 && charCode <= 122) {
            let p = charCode - 97;
            let c = mod(p + shift, 26);
            newChar = String.fromCharCode(97 + c);
            explanation = `حرف المفتاح: <strong>${keyChar}</strong> (إزاحة ${Math.abs(shift)}) → (${p} ${isDecrypt?'-':'+'} ${Math.abs(shift)}) mod 26 = ${c}`;
            j++;
        } else if (charCode >= 65 && charCode <= 90) {
            let p = charCode - 65;
            let c = mod(p + shift, 26);
            newChar = String.fromCharCode(65 + c);
            explanation = `حرف المفتاح: <strong>${keyChar}</strong> (إزاحة ${Math.abs(shift)}) → (${p} ${isDecrypt?'-':'+'} ${Math.abs(shift)}) mod 26 = ${c}`;
            j++;
        }
        result += newChar;
        steps += buildStepHTML(origChar, newChar, explanation);
    }
    return { result, steps };
}


// ============================================================
// 5. AUTOKEY CIPHER (تشفرة المفتاح التلقائي)
// ============================================================
function autokeyCipherSteps(text, key, isDecrypt) {
    let cleanKey = key.toLowerCase().replace(/[^a-z]/g, '');
    if (cleanKey.length === 0) throw new Error('المفتاح يجب أن يحتوي على حروف إنجليزية');

    // بناء مفتاح Autokey: المفتاح الأساسي + النص الأصلي (أو النص المفكوك عند فك التشفير)
    let textLetters = text.toLowerCase().replace(/[^a-z]/g, '');
    let fullKey = cleanKey;
    
    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>الفرق عن Vigenère:</strong> بعد حروف المفتاح ننتقل لاستخدام حروف النص الأصلي (Plaintext) نفسه كمفتاح بدلاً من تكرار المفتاح.<br>
        المفتاح الابتدائي: <strong>${cleanKey}</strong>
    </p>`;
    let j = 0;

    for (let i = 0; i < text.length; i++) {
        let charCode = text.charCodeAt(i);
        let origChar = text[i];
        let newChar = origChar;
        let explanation = 'رمز أو مسافة (لا يتأثر)';

        if ((charCode >= 97 && charCode <= 122) || (charCode >= 65 && charCode <= 90)) {
            let isLower = charCode >= 97;
            let p = isLower ? charCode - 97 : charCode - 65;
            let keyChar, shift;

            if (j < fullKey.length) {
                keyChar = fullKey[j];
            } else {
                keyChar = fullKey[j]; // Already extended below
            }
            shift = keyChar.charCodeAt(0) - 97;

            let c;
            if (isDecrypt) {
                c = mod(p - shift, 26);
                // عند فك التشفير: الحرف المفكوك يُضاف للمفتاح
                fullKey += String.fromCharCode(97 + c);
            } else {
                c = mod(p + shift, 26);
                // عند التشفير: الحرف الأصلي يُضاف للمفتاح
                fullKey += String.fromCharCode(97 + p);
            }

            newChar = String.fromCharCode((isLower ? 97 : 65) + c);
            explanation = `مفتاح[${j}] = <strong>${keyChar}</strong> (${shift}) → (${p} ${isDecrypt?'-':'+'} ${shift}) mod 26 = ${c}`;
            j++;
        }
        result += newChar;
        steps += buildStepHTML(origChar, newChar, explanation);
    }
    return { result, steps };
}


// ============================================================
// 6. PLAYFAIR CIPHER (تشفرة بلايفير)
// ============================================================
function playfairCipherSteps(text, key, isDecrypt) {
    key = key.toLowerCase().replace(/[^a-z]/g, '').replace(/j/g, 'i');
    let cleaned = text.toLowerCase().replace(/[^a-z]/g, '').replace(/j/g, 'i');
    if (cleaned.length === 0) throw new Error('النص يجب أن يحتوي على حروف إنجليزية');

    // بناء مصفوفة 5x5
    let seen = new Set();
    let matrix = [];
    let fullStr = key + 'abcdefghiklmnopqrstuvwxyz';
    for (let ch of fullStr) {
        if (!seen.has(ch)) { seen.add(ch); matrix.push(ch); }
    }

    function getPos(ch) {
        let idx = matrix.indexOf(ch);
        return [Math.floor(idx / 5), idx % 5];
    }

    // تقسيم النص إلى أزواج
    let pairs = [];
    let i = 0;
    while (i < cleaned.length) {
        let a = cleaned[i];
        let b = (i + 1 < cleaned.length) ? cleaned[i + 1] : 'x';
        if (a === b) { b = 'x'; i++; } else { i += 2; }
        pairs.push([a, b]);
    }

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>بلايفير:</strong> يتم بناء مصفوفة 5×5 من المفتاح ثم تشفير النص على شكل أزواج حرفين.<br>
        المصفوفة:<br>
        <code style="color:#00b4d8; font-size:16px; letter-spacing:4px; line-height:1.8;">
        ${matrix.slice(0,5).join(' ')}<br>
        ${matrix.slice(5,10).join(' ')}<br>
        ${matrix.slice(10,15).join(' ')}<br>
        ${matrix.slice(15,20).join(' ')}<br>
        ${matrix.slice(20,25).join(' ')}
        </code>
    </p>`;

    for (let pair of pairs) {
        let [r1, c1] = getPos(pair[0]);
        let [r2, c2] = getPos(pair[1]);
        let e1, e2, rule;

        if (r1 === r2) {
            // نفس الصف
            e1 = matrix[r1 * 5 + mod(isDecrypt ? c1 - 1 : c1 + 1, 5)];
            e2 = matrix[r2 * 5 + mod(isDecrypt ? c2 - 1 : c2 + 1, 5)];
            rule = `نفس الصف → ${isDecrypt ? 'انقل يسار' : 'انقل يمين'}`;
        } else if (c1 === c2) {
            // نفس العمود
            e1 = matrix[mod(isDecrypt ? r1 - 1 : r1 + 1, 5) * 5 + c1];
            e2 = matrix[mod(isDecrypt ? r2 - 1 : r2 + 1, 5) * 5 + c2];
            rule = `نفس العمود → ${isDecrypt ? 'انقل لأعلى' : 'انقل لأسفل'}`;
        } else {
            // مستطيل
            e1 = matrix[r1 * 5 + c2];
            e2 = matrix[r2 * 5 + c1];
            rule = 'مستطيل → تبادل الأعمدة';
        }

        result += e1 + e2;
        steps += `
            <div class="step-item">
                <span class="step-char">${pair[0]}</span><span class="step-char" style="margin-right:-8px;">${pair[1]}</span>
                <span class="step-arrow">➔</span>
                <span class="step-char new">${e1}</span><span class="step-char new" style="margin-right:-8px;">${e2}</span>
                <span class="step-info">${rule} | (${r1},${c1}) (${r2},${c2})</span>
            </div>`;
    }

    // إعادة الحالة الأصلية (uppercase/lowercase)
    let finalResult = '';
    let ri = 0;
    for (let ch of text) {
        if (/[a-zA-Z]/.test(ch)) {
            let rc = result[ri] || '';
            finalResult += (ch === ch.toUpperCase()) ? rc.toUpperCase() : rc;
            ri++;
        } else {
            finalResult += ch;
        }
    }
    // إضافة أي أحرف إضافية (padding)
    while (ri < result.length) { finalResult += result[ri]; ri++; }

    return { result: finalResult, steps };
}


// ============================================================
// 7. HILL CIPHER (تشفرة هيل)
// ============================================================
function hillCipherSteps(text, keyStr, isDecrypt) {
    let nums = keyStr.split(',').map(s => parseInt(s.trim()));
    if (nums.length !== 4 || nums.some(isNaN)) {
        throw new Error('المفتاح يجب أن يكون 4 أرقام مفصولة بفاصلة (مثل 6,24,1,13)');
    }

    let [a, b, c, d] = nums;
    let det = mod(a * d - b * c, 26);
    let detInv;
    try { detInv = modInverse(det, 26); } 
    catch(e) { throw new Error('المصفوفة غير قابلة للانعكاس (المحدد ليس له معكوس ضربي في mod 26)'); }

    // مصفوفة المعكوس
    let invA = mod(detInv * d, 26);
    let invB = mod(detInv * (-b), 26);
    let invC = mod(detInv * (-c), 26);
    let invD = mod(detInv * a, 26);

    let cleaned = text.toLowerCase().replace(/[^a-z]/g, '');
    if (cleaned.length % 2 !== 0) cleaned += 'x'; // padding

    let useMatrix = isDecrypt ? [invA, invB, invC, invD] : [a, b, c, d];

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>هيل:</strong> يتم تقسيم النص إلى أزواج وضربها في مصفوفة المفتاح 2×2.<br>
        المصفوفة: [${a}, ${b}] [${c}, ${d}] | المحدد: ${det}
        ${isDecrypt ? `<br>المصفوفة المعكوسة: [${invA}, ${invB}] [${invC}, ${invD}]` : ''}
    </p>`;

    for (let i = 0; i < cleaned.length; i += 2) {
        let p1 = cleaned.charCodeAt(i) - 97;
        let p2 = cleaned.charCodeAt(i + 1) - 97;

        let c1 = mod(useMatrix[0] * p1 + useMatrix[1] * p2, 26);
        let c2 = mod(useMatrix[2] * p1 + useMatrix[3] * p2, 26);

        let ch1 = String.fromCharCode(97 + c1);
        let ch2 = String.fromCharCode(97 + c2);
        result += ch1 + ch2;

        steps += `
            <div class="step-item">
                <span class="step-char">${cleaned[i]}</span><span class="step-char" style="margin-right:-8px;">${cleaned[i+1]}</span>
                <span class="step-arrow">➔</span>
                <span class="step-char new">${ch1}</span><span class="step-char new" style="margin-right:-8px;">${ch2}</span>
                <span class="step-info">[${useMatrix[0]}×${p1} + ${useMatrix[1]}×${p2}] mod 26 = ${c1}, [${useMatrix[2]}×${p1} + ${useMatrix[3]}×${p2}] mod 26 = ${c2}</span>
            </div>`;
    }
    return { result, steps };
}


// ============================================================
// 8. RAIL FENCE CIPHER (سياج السكة الحديد)
// ============================================================
function railFenceCipherSteps(text, rails, isDecrypt) {
    if (isNaN(rails) || rails < 2) throw new Error('عدد السكك يجب أن يكون رقم 2 أو أكثر');

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>سياج السكة الحديد:</strong> يتم كتابة النص بشكل زجزاجي على <strong>${rails}</strong> سكك ثم قراءته صف بصف.<br>
    </p>`;

    if (!isDecrypt) {
        // Encrypt
        let fence = Array.from({length: rails}, () => []);
        let rail = 0, dir = 1;

        for (let i = 0; i < text.length; i++) {
            fence[rail].push(text[i]);
            if (rail === 0) dir = 1;
            if (rail === rails - 1) dir = -1;
            rail += dir;
        }

        // عرض الشكل الزجزاجي
        steps += `<div class="step-item" style="display:block; text-align:left; direction:ltr; font-family: monospace;">`;
        for (let r = 0; r < rails; r++) {
            let railStr = '';
            let currentRail = 0, currentDir = 1;
            for (let i = 0; i < text.length; i++) {
                if (currentRail === r) {
                    railStr += `<span style="color:${r===0?'#ef233c':r===rails-1?'#00b4d8':'#ffd60a'}">${text[i]}</span>`;
                } else {
                    railStr += '<span style="color:#555;">·</span>';
                }
                if (currentRail === 0) currentDir = 1;
                if (currentRail === rails - 1) currentDir = -1;
                currentRail += currentDir;
            }
            steps += `سكة ${r + 1}: ${railStr}<br>`;
        }
        steps += `</div>`;

        for (let r = 0; r < rails; r++) {
            result += fence[r].join('');
        }
    } else {
        // Decrypt
        let len = text.length;
        let pattern = [];
        let rail = 0, dir = 1;
        for (let i = 0; i < len; i++) {
            pattern.push(rail);
            if (rail === 0) dir = 1;
            if (rail === rails - 1) dir = -1;
            rail += dir;
        }

        let railLens = new Array(rails).fill(0);
        for (let r of pattern) railLens[r]++;

        let railStarts = [];
        let idx = 0;
        for (let r = 0; r < rails; r++) {
            railStarts.push(idx);
            idx += railLens[r];
        }

        let railPos = [...railStarts];
        let decoded = new Array(len);
        for (let i = 0; i < len; i++) {
            let r = pattern[i];
            decoded[i] = text[railPos[r]];
            railPos[r]++;
        }
        result = decoded.join('');

        steps += `<div class="step-item" style="display:block; text-align:right;">
            <p style="color:#cbd4d8;">يتم توزيع أحرف النص المشفر على السكك بالترتيب ثم قراءتها بالنمط الزجزاجي لاستخراج النص الأصلي.</p>
        </div>`;
    }

    return { result, steps };
}


// ============================================================
// 9. PERMUTATION CIPHER (تبديل المواقع)
// ============================================================
function permutationCipherSteps(text, keyStr, isDecrypt) {
    let perm = keyStr.split(',').map(s => parseInt(s.trim()));
    let n = perm.length;
    
    if (perm.some(isNaN) || n < 2) throw new Error('ترتيب التبديل يجب أن يكون أرقام مفصولة بفاصلة (مثل 3,1,4,2)');
    
    // التحقق أن الأرقام تمثل تبديلاً صحيحاً (1 إلى n)
    let sorted = [...perm].sort((a,b) => a-b);
    for (let i = 0; i < n; i++) {
        if (sorted[i] !== i + 1) throw new Error(`التبديل غير صحيح! يجب أن يحتوي على الأرقام من 1 إلى ${n}`);
    }

    // بناء تبديل عكسي
    let invPerm = new Array(n);
    for (let i = 0; i < n; i++) {
        invPerm[perm[i] - 1] = i + 1;
    }

    let usePerm = isDecrypt ? invPerm : perm;

    // padding
    let padded = text;
    while (padded.length % n !== 0) padded += ' ';

    let result = '';
    let steps = `<p class="step-desc-main">
        <strong>تبديل المواقع:</strong> يتم تقسيم النص إلى بلوكات بحجم <strong>${n}</strong> ثم إعادة ترتيب المواقع.<br>
        التبديل: [${perm.join(', ')}]${isDecrypt ? ` | العكسي: [${invPerm.join(', ')}]` : ''}
    </p>`;

    for (let i = 0; i < padded.length; i += n) {
        let block = padded.substring(i, i + n);
        let newBlock = new Array(n);
        
        for (let j = 0; j < n; j++) {
            newBlock[usePerm[j] - 1] = block[j];
        }
        
        let permutedBlock = newBlock.join('');
        result += permutedBlock;

        steps += `
            <div class="step-item" style="display:block;">
                <div style="display:flex; align-items:center; gap:10px;">
                    ${block.split('').map((ch, idx) => `<span class="step-char">${ch === ' ' ? '␣' : ch}<sub style="font-size:10px;">${idx+1}</sub></span>`).join('')}
                    <span class="step-arrow">➔</span>
                    ${permutedBlock.split('').map((ch, idx) => `<span class="step-char new">${ch === ' ' ? '␣' : ch}<sub style="font-size:10px;">${idx+1}</sub></span>`).join('')}
                </div>
            </div>`;
    }

    return { result: result.trimEnd(), steps };
}


// ============================================================
// 10. AES & DES (خوارزميات حديثة)
// ============================================================
function advancedCipherSteps(algo, text, key, isDecrypt, title) {
    let result = '';
    let modeText = isDecrypt ? 'فك التشفير' : 'التشفير';
    
    if (isDecrypt) {
        const bytes = algo === 'aes' ? CryptoJS.AES.decrypt(text, key) : CryptoJS.DES.decrypt(text, key);
        result = bytes.toString(CryptoJS.enc.Utf8);
        if(!result) throw new Error(`المفتاح أو النص غير صحيح لعملية ${modeText}`);
    } else {
        result = algo === 'aes' ? CryptoJS.AES.encrypt(text, key).toString() : CryptoJS.DES.encrypt(text, key).toString();
    }

    let steps = `
        <p class="step-desc-main">بما أن هذه الخوارزمية (<strong>${algo.toUpperCase()}</strong>) هي خوارزمية قياسية متقدمة جدًا، فهي لا تقوم بتشفير البيانات حرفاً بحرف، بل تقوم بالآتي رياضياً:</p>
        <div class="step-item" style="display:block; text-align:right;">
            <ol style="margin-right:20px; color:#cbd4d8; line-height:1.8;">
                <li>تحويل النص (Plaintext) والمفتاح (Key) إلى نظام الثنائيات (Bits).</li>
                <li>${isDecrypt ? 'فك خلط' : 'خلط'} وتقسيم البيانات إلى "بلوكات" (Blocks) بحجم ثابت.</li>
                <li>تمرير كل بلوك عبر جولات (Rounds) رياضية شديدة التعقيد.</li>
                <li>تغليف النتيجة بشكل يعتمد على المفتاح السري: <strong>${key}</strong>.</li>
            </ol>
        </div>
        <p class="step-desc-main" style="margin-top:10px;"><em>النتيجة النهائية هي كود لا يمكن تتبع أثره أبداً بدون المفتاح السري الصحيح.</em></p>
    `;
    return { result, steps };
}


// ============================================================
// 11. BASE64
// ============================================================
function base64Steps(text, isDecrypt) {
    let result = '';
    try {
        if (isDecrypt) { result = decodeURIComponent(escape(window.atob(text))); }
        else { result = window.btoa(unescape(encodeURIComponent(text))); }
    } catch (e) { throw new Error('النص المدخل غير صالح لفك ترميز Base64'); }

    let steps = `
        <p class="step-desc-main">ترميز Base64 ليس تشفيراً بالمعنى الحرفي، بل هو <strong>"ترميز" للبيانات بدون مفتاح حماية.</strong></p>
        <div class="step-item" style="display:block; text-align:right;">
            <p style="color:#cbd4d8; line-height:1.8;">يتم تحويل كل 3 بايتس من النص إلى 4 رموز من 64 رمزاً أساسياً (A-Z, a-z, 0-9, +, /).</p>
            <p style="color:#8bd3c7; font-size:14px; margin-top:5px;">يُستخدم بشكل شائع لنقل الملفات والصور عبر بروتوكولات بسيطة كالإيميل.</p>
        </div>`;
    return { result, steps };
}


// ============================================================
// 12. HASHING (MD5, SHA-1, SHA-256, SHA-512)
// ============================================================
function hashSteps(algo, text, title) {
    let result = '';
    switch(algo) {
        case 'md5': result = CryptoJS.MD5(text).toString(); break;
        case 'sha1': result = CryptoJS.SHA1(text).toString(); break;
        case 'sha256': result = CryptoJS.SHA256(text).toString(); break;
        case 'sha512': result = CryptoJS.SHA512(text).toString(); break;
    }

    let steps = `
        <p class="step-desc-main">التجزئة باستخدام <strong>${algo.toUpperCase()}</strong> هي عملية رياضية في <strong>اتجاه واحد فقط (One-way Function)</strong>.</p>
        <div class="step-item" style="display:block; text-align:right;">
            <ul style="margin-right:20px; color:#cbd4d8; line-height:1.8;">
                <li>تحويل النص المدخل إلى سلسلة بتات.</li>
                <li>تطبيق معادلات التجزئة الرياضية التي تمسح أي أثر بالنص الأصلي.</li>
                <li>استخراج بصمة ثابتة الطول فريدة من نوعها.</li>
                <li><strong>مستحيل:</strong> لا يمكن إعادة البصمة (${result.substring(0, 10)}...) إلى أصلها.</li>
            </ul>
        </div>`;
    return { result, steps };
}
