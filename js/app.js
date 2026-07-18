// ================================================================
// 主应用 (app.js) - 状态 & 渲染 & 事件绑定
// ================================================================

// ---------- 全局状态 ----------
const state = {
    mode: 'single',
    text: '蛋仔派对真有趣',
    singleColor: '#6c8cff',
    startColor: '#a6c0fe',
    endColor: '#e284c2',
    stopPositions: [0, 33.33, 66.67, 100],
    stopColors: ['#a6c0fe', '#b5b1ef', '#c4a2e0', '#e284c2'],
    dragIndex: -1,
    dragging: false,
};

// ---------- DOM 引用 ----------
const textInput = document.getElementById('textInput');
const charCount = document.getElementById('charCount');
const modeToggle = document.getElementById('modeToggle');
const modeBtns = modeToggle.querySelectorAll('.mode-btn');
const colorBarTrack = document.getElementById('colorBarTrack');
const gradientBg = document.getElementById('gradientBg');
const stopsContainer = document.getElementById('stopsContainer');
const colorList = document.getElementById('colorList');
const previewBox = document.getElementById('previewBox');
const outputCode = document.getElementById('outputCode');
const copyBtn = document.getElementById('copyBtn');
const limitWarning = document.getElementById('limitWarning');
const inputHint = document.getElementById('inputHint');
const presetHot = document.getElementById('presetHot');
const presetGroup = document.getElementById('presetGroup');
const startTrigger = document.getElementById('startTrigger');
const endTrigger = document.getElementById('endTrigger');
const colorBarTip = document.getElementById('colorBarTip');

// ---------- 核心逻辑 ----------
function updateStopColors() {
    const start = state.startColor;
    const end = state.endColor;
    state.stopColors = state.stopPositions.map(p => lerpColor(start, end, p / 100));
}

function generateCode() {
    const text = state.text;
    if (!text) return '';
    if (state.mode === 'single') {
        return `#c${state.singleColor.slice(1)}${text}`;
    } else {
        const parts = splitText4(text);
        let code = '';
        for (let i = 0; i < 4; i++) {
            if (parts[i]) {
                code += `#c${state.stopColors[i].slice(1)}${parts[i]}`;
            }
        }
        return code;
    }
}

function sortStops() {
    let changed = true;
    while (changed) {
        changed = false;
        for (let i = 0; i < state.stopPositions.length - 1; i++) {
            if (state.stopPositions[i] > state.stopPositions[i + 1]) {
                [state.stopPositions[i], state.stopPositions[i + 1]] = [state.stopPositions[i + 1], state.stopPositions[i]];
                if (state.dragIndex === i) state.dragIndex = i + 1;
                else if (state.dragIndex === i + 1) state.dragIndex = i;
                changed = true;
            }
        }
    }
    updateStopColors();
}

// ---- 渲染 ----
function renderPreview() {
    const text = state.text;
    if (!text) {
        previewBox.innerHTML = '<span style="color:rgba(255,255,255,0.15);font-weight:400;">输入文字后预览</span>';
        return;
    }
    if (state.mode === 'single') {
        previewBox.innerHTML = `<span style="color:${state.singleColor};">${text}</span>`;
    } else {
        const parts = splitText4(text);
        let html = '';
        for (let i = 0; i < 4; i++) {
            if (parts[i]) {
                html += `<span style="color:${state.stopColors[i]};">${parts[i]}</span>`;
            }
        }
        previewBox.innerHTML = html || '<span style="color:rgba(255,255,255,0.15);">(空)</span>';
    }
}

function updateColorBarTip() {
    if (state.mode === 'single') {
        colorBarTip.textContent = '（tips:点击色条调整颜色）';
    } else {
        colorBarTip.textContent = '（tips:点击上面的两端小圆改变渐变色，滑动下面的小圆调整每段的颜色）';
    }
}

function renderColorList() {
    colorList.innerHTML = '';
    for (let i = 0; i < 4; i++) {
        const item = document.createElement('div');
        item.className = 'color-item';

        const swatch = document.createElement('div');
        swatch.className = 'item-swatch';
        swatch.style.background = state.stopColors[i];
        swatch.style.cursor = 'pointer';
        swatch.addEventListener('click', () => handleStopDoubleClick(i));
        item.appendChild(swatch);

        const info = document.createElement('div');
        info.className = 'item-info';

        const text = document.createElement('span');
        text.className = 'item-text';
        text.textContent = state.stopColors[i].toUpperCase();
        info.appendChild(text);

        const input = document.createElement('input');
        input.type = 'number';
        input.min = 0;
        input.max = 100;
        input.step = 'any';
        input.className = 'pos-input';
        input.dataset.index = i;
        input.value = Math.round(state.stopPositions[i] * 100) / 100;
        info.appendChild(input);

        item.appendChild(info);
        colorList.appendChild(item);

        input.addEventListener('blur', function() {
            const idx = parseInt(this.dataset.index);
            let val = parseFloat(this.value);
            if (isNaN(val)) val = state.stopPositions[idx];
            else { val = Math.abs(val); val = Math.min(100, Math.max(0, val)); }
            state.stopPositions[idx] = val;
            sortStops();
            renderAll();
        });
        input.addEventListener('keydown', function(e) { if (e.key === 'Enter') this.blur(); });
    }
}

function renderGradientBar() {
    const start = state.startColor;
    const end = state.endColor;
    gradientBg.style.background = `linear-gradient(90deg, ${start} 0%, ${end} 100%)`;

    startTrigger.style.background = start;
    endTrigger.style.background = end;

    const oldPins = stopsContainer.querySelectorAll('.stop-pin');
    oldPins.forEach(el => el.remove());

    for (let i = 0; i < 4; i++) {
        const pin = document.createElement('div');
        pin.className = 'stop-pin';
        pin.dataset.index = i;
        pin.style.left = state.stopPositions[i] + '%';

        const body = document.createElement('div');
        body.className = 'pin-body solid';
        body.style.background = state.stopColors[i];
        pin.appendChild(body);

        pin.addEventListener('pointerdown', (e) => onStopPointerDown(e, i));

        pin.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            handleStopDoubleClick(i);
        });

        stopsContainer.appendChild(pin);
    }

    renderColorList();
}

function renderSingleBar() {
    gradientBg.style.background = state.singleColor;
    startTrigger.style.display = 'none';
    endTrigger.style.display = 'none';
    stopsContainer.querySelectorAll('.stop-pin').forEach(el => el.remove());
    colorList.innerHTML = '';
    colorBarTrack.onclick = () => handleSingleClick();
}

function showGradientTriggers() {
    startTrigger.style.display = 'block';
    endTrigger.style.display = 'block';
    colorBarTrack.onclick = null;
}

// ---- 交互回调 ----
async function handleSingleClick() {
    const result = await openPicker('single');
    if (result) {
        state.singleColor = result;
        renderAll();
    }
}

async function handleEndpointClick(target) {
    const result = await openPicker(target);
    if (result) {
        if (target === 'start') state.startColor = result;
        else if (target === 'end') state.endColor = result;
        updateStopColors();
        renderAll();
    }
}

async function handleStopDoubleClick(index) {
    const result = await openPicker('stop', index);
    if (result) {
        const pos = state.stopPositions[index];
        if (pos <= 50) {
            state.startColor = result;
        } else {
            state.endColor = result;
        }
        updateStopColors();
        renderAll();
    }
}

// ---- 色标拖拽 (Pointer) ----
let stopPointerId = null;

function getPin(index) {
    return stopsContainer.querySelector(`.stop-pin[data-index="${index}"]`);
}

function onStopPointerDown(e, index) {
    e.preventDefault();
    if (state.mode !== 'gradient') return;
    state.dragging = true;
    state.dragIndex = index;
    const pin = getPin(index);
    if (pin) pin.classList.add('dragging');

    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    stopPointerId = e.pointerId;

    target.addEventListener('pointermove', onStopPointerMove);
    target.addEventListener('pointerup', onStopPointerUp);
    target.addEventListener('pointercancel', onStopPointerUp);
}

function onStopPointerMove(e) {
    if (!state.dragging) return;
    e.preventDefault();
    const rect = stopsContainer.getBoundingClientRect();
    let pos = ((e.clientX - rect.left) / rect.width) * 100;
    pos = Math.max(0, Math.min(100, pos));
    state.stopPositions[state.dragIndex] = pos;
    sortStops();
    updatePinsAndList();
    const pins = stopsContainer.querySelectorAll('.stop-pin');
    pins.forEach(p => p.classList.remove('dragging'));
    const currentPin = getPin(state.dragIndex);
    if (currentPin) currentPin.classList.add('dragging');
}

function onStopPointerUp(e) {
    if (!state.dragging) return;
    const pin = getPin(state.dragIndex);
    if (pin) pin.classList.remove('dragging');
    state.dragging = false;
    state.dragIndex = -1;

    const target = e.currentTarget;
    target.removeEventListener('pointermove', onStopPointerMove);
    target.removeEventListener('pointerup', onStopPointerUp);
    target.removeEventListener('pointercancel', onStopPointerUp);
    if (stopPointerId !== null) {
        try { target.releasePointerCapture(stopPointerId); } catch (ex) {}
        stopPointerId = null;
    }
    sortStops();
    renderAll();
}

function updatePinsAndList() {
    const pins = stopsContainer.querySelectorAll('.stop-pin');
    pins.forEach((pin, i) => {
        pin.dataset.index = i;
        pin.style.left = state.stopPositions[i] + '%';
        const body = pin.querySelector('.pin-body');
        if (body) body.style.background = state.stopColors[i];
    });
    const items = colorList.querySelectorAll('.color-item');
    items.forEach((item, i) => {
        const swatch = item.querySelector('.item-swatch');
        if (swatch) swatch.style.background = state.stopColors[i];
        const text = item.querySelector('.item-text');
        if (text) text.textContent = state.stopColors[i].toUpperCase();
        const input = item.querySelector('.pos-input');
        if (input) {
            input.value = Math.round(state.stopPositions[i] * 100) / 100;
            input.dataset.index = i;
        }
    });
    renderPreview();
    const code = generateCode();
    outputCode.textContent = code || '（请先输入文本）';
    if (code.length > 50) {
        limitWarning.classList.add('show');
    } else {
        limitWarning.classList.remove('show');
    }
}

// ---- 预设 ----
function applyPreset() {
    if (state.mode !== 'gradient') {
        state.mode = 'gradient';
        modeBtns.forEach(b => b.classList.remove('active'));
        document.querySelector('.mode-btn[data-mode="gradient"]').classList.add('active');
    }
    const colors = ['#a6c0fe', '#b5b1ef', '#c4a2e0', '#e284c2'];
    state.startColor = colors[0];
    state.endColor = colors[3];
    const pos1 = findColorPosition(colors[1], colors[0], colors[3]);
    const pos2 = findColorPosition(colors[2], colors[0], colors[3]);
    state.stopPositions = [0, pos1 * 100, pos2 * 100, 100];
    updateStopColors();
    renderAll();
    presetHot.style.transform = 'scale(0.92)';
    setTimeout(() => presetHot.style.transform = '', 200);
}

// ---- 主渲染 ----
function renderAll() {
    const len = state.text.length;
    charCount.textContent = len + ' 字';

    updateStopColors();

    if (state.mode === 'single') {
        renderSingleBar();
        presetGroup.classList.add('hidden');
        startTrigger.style.display = 'none';
        endTrigger.style.display = 'none';
    } else {
        showGradientTriggers();
        renderGradientBar();
        presetGroup.classList.remove('hidden');
        startTrigger.style.display = 'block';
        endTrigger.style.display = 'block';
    }

    renderPreview();
    updateColorBarTip();

    const code = generateCode();
    outputCode.textContent = code || '（请先输入文本）';

    if (state.mode === 'gradient' && len > 0 && len < 4) {
        inputHint.classList.add('show');
    } else {
        inputHint.classList.remove('show');
    }

    if (code.length > 50) {
        limitWarning.classList.add('show');
    } else {
        limitWarning.classList.remove('show');
    }
}

// ---- 复制 ----
let copyTimeout = null;

function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); showCopied(); } catch (e) {}
    document.body.removeChild(ta);
}

function showCopied() {
    copyBtn.classList.add('copied');
    copyBtn.innerHTML = '<span class="icon">✅</span> 已复制';
    clearTimeout(copyTimeout);
    copyTimeout = setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.innerHTML = '<span class="icon">📄</span> 复制';
    }, 2000);
}

// ---- 事件绑定 ----
modeBtns.forEach(btn => {
    btn.addEventListener('click', function() {
        const mode = this.dataset.mode;
        if (mode === state.mode) return;
        state.mode = mode;
        modeBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        renderAll();
    });
});

textInput.addEventListener('input', function() {
    state.text = this.value || '';
    renderAll();
});

presetHot.addEventListener('click', applyPreset);

copyBtn.addEventListener('click', function() {
    const text = outputCode.textContent;
    if (!text || text === '（请先输入文本）') return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showCopied()).catch(() => fallbackCopy(text));
    } else {
        fallbackCopy(text);
    }
});

startTrigger.addEventListener('click', () => {
    if (state.mode === 'gradient') handleEndpointClick('start');
});
endTrigger.addEventListener('click', () => {
    if (state.mode === 'gradient') handleEndpointClick('end');
});

// 全局清理（防止指针悬空）
document.addEventListener('pointerup', function(e) {
    if (state.dragging) {
        const pin = getPin(state.dragIndex);
        if (pin) pin.classList.remove('dragging');
        state.dragging = false;
        state.dragIndex = -1;
        const target = e.target;
        if (target && target.removeEventListener) {
            target.removeEventListener('pointermove', onStopPointerMove);
            target.removeEventListener('pointerup', onStopPointerUp);
            target.removeEventListener('pointercancel', onStopPointerUp);
        }
        if (stopPointerId !== null) {
            try { if (target) target.releasePointerCapture(stopPointerId); } catch (ex) {}
            stopPointerId = null;
        }
        renderAll();
    }
});

// ---- 初始化 ----
function init() {
    state.text = textInput.value || '蛋仔派对真有趣';
    state.singleColor = '#6c8cff';
    state.startColor = '#a6c0fe';
    state.endColor = '#e284c2';
    state.stopPositions = [0, 33.33, 66.67, 100];
    updateStopColors();

    drawHue(); // 绘制拾色器色相条
    renderAll();

    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (state.mode === 'gradient') renderAll();
        }, 100);
    });
}

init();