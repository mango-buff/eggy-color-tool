// ================================================================
// 拾色器 (picker.js) - 弹窗 & 颜色选择交互
// ================================================================

// ---------- DOM 引用 ----------
const pickerModal = document.getElementById('pickerModal');
const pickerCanvas = document.getElementById('picker-canvas');
const pickerCtx = pickerCanvas.getContext('2d');
const pickerIndicator = document.getElementById('pickerIndicator');
const pickerContainer = document.getElementById('pickerContainer');
const hueCanvas = document.getElementById('hue-canvas');
const hueCtx = hueCanvas.getContext('2d');
const hueSlider = document.getElementById('hueSlider');
const hueContainer = document.getElementById('hueContainer');
const pickerPreviewSwatch = document.getElementById('pickerPreviewSwatch');
const hexCodeInput = document.getElementById('hexCode');
const rSlider = document.getElementById('r-slider');
const gSlider = document.getElementById('g-slider');
const bSlider = document.getElementById('b-slider');
const rVal = document.getElementById('r-val');
const gVal = document.getElementById('g-val');
const bVal = document.getElementById('b-val');
const pickerConfirm = document.getElementById('pickerConfirm');
const pickerCancel = document.getElementById('pickerCancel');

// ---------- 拾色器状态 ----------
let pickerHSV = { h: 0, s: 1, v: 1 };
let pickerRGB = { r: 255, g: 0, b: 0 };
let pickerLastValidHex = '#FFFFFF';
let pickerUpdating = false;
let pickerTarget = null;
let pickerStopIndex = -1;
let pickerResolve = null;

// ---------- 绘制函数 ----------
function drawPicker(hue) {
    const w = pickerCanvas.width, h = pickerCanvas.height;
    pickerCtx.clearRect(0, 0, w, h);
    const grad1 = pickerCtx.createLinearGradient(0, 0, w, 0);
    grad1.addColorStop(0, 'white');
    grad1.addColorStop(1, `hsl(${hue}, 100%, 50%)`);
    pickerCtx.fillStyle = grad1;
    pickerCtx.fillRect(0, 0, w, h);
    const grad2 = pickerCtx.createLinearGradient(0, 0, 0, h);
    grad2.addColorStop(0, 'rgba(0,0,0,0)');
    grad2.addColorStop(1, 'rgba(0,0,0,1)');
    pickerCtx.fillStyle = grad2;
    pickerCtx.fillRect(0, 0, w, h);
}

function drawHue() {
    const w = hueCanvas.width, h = hueCanvas.height;
    const grad = hueCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'hsl(0, 100%, 50%)');
    grad.addColorStop(1/6, 'hsl(60, 100%, 50%)');
    grad.addColorStop(1/3, 'hsl(120, 100%, 50%)');
    grad.addColorStop(1/2, 'hsl(180, 100%, 50%)');
    grad.addColorStop(2/3, 'hsl(240, 100%, 50%)');
    grad.addColorStop(5/6, 'hsl(300, 100%, 50%)');
    grad.addColorStop(1, 'hsl(360, 100%, 50%)');
    hueCtx.fillStyle = grad;
    hueCtx.fillRect(0, 0, w, h);
}

function updatePickerFromHSV(h, s, v) {
    pickerHSV = { h, s, v };
    const rgb = HSVtoRGB(h, s, v);
    pickerRGB = rgb;
    const hex = RGBtoHex(rgb.r, rgb.g, rgb.b);
    pickerLastValidHex = hex.toUpperCase();

    pickerPreviewSwatch.style.backgroundColor = hex;
    pickerUpdating = true;
    hexCodeInput.value = hex.toUpperCase();
    pickerUpdating = false;

    rSlider.value = rgb.r;
    rVal.value = rgb.r;
    gSlider.value = rgb.g;
    gVal.value = rgb.g;
    bSlider.value = rgb.b;
    bVal.value = rgb.b;

    rSlider.style.background = `linear-gradient(to right, rgb(0,${rgb.g},${rgb.b}), rgb(255,${rgb.g},${rgb.b}))`;
    gSlider.style.background = `linear-gradient(to right, rgb(${rgb.r},0,${rgb.b}), rgb(${rgb.r},255,${rgb.b}))`;
    bSlider.style.background = `linear-gradient(to right, rgb(${rgb.r},${rgb.g},0), rgb(${rgb.r},${rgb.g},255))`;

    drawPicker(h);
    const absColor = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    pickerIndicator.style.backgroundColor = absColor;
    rSlider.style.setProperty('--thumb-color', absColor);
    gSlider.style.setProperty('--thumb-color', absColor);
    bSlider.style.setProperty('--thumb-color', absColor);

    pickerIndicator.style.left = `${s * 100}%`;
    pickerIndicator.style.top = `${(1 - v) * 100}%`;
    hueSlider.style.top = `${(h / 360) * 100}%`;
}

function setPickerColor(hex) {
    const rgb = hexToRgb(hex);
    const hsv = RGBtoHSV(rgb.r, rgb.g, rgb.b);
    updatePickerFromHSV(hsv.h, hsv.s, hsv.v);
}

// ---- 拾色器拖拽 (Pointer Events) ----
function setupPickerDrag() {
    let active = false;

    function getPos(e) {
        const rect = pickerContainer.getBoundingClientRect();
        const clientX = e.clientX !== undefined ? e.clientX : e.pageX;
        const clientY = e.clientY !== undefined ? e.clientY : e.pageY;
        let x = (clientX - rect.left) / rect.width;
        let y = (clientY - rect.top) / rect.height;
        x = Math.min(1, Math.max(0, x));
        y = Math.min(1, Math.max(0, y));
        return { x, y };
    }

    function onPointerDown(e) {
        e.preventDefault();
        active = true;
        const pos = getPos(e);
        updatePickerFromHSV(pickerHSV.h, pos.x, 1 - pos.y);
        pickerContainer.setPointerCapture(e.pointerId);
        pickerContainer.addEventListener('pointermove', onPointerMove);
        pickerContainer.addEventListener('pointerup', onPointerUp);
        pickerContainer.addEventListener('pointercancel', onPointerUp);
    }

    function onPointerMove(e) {
        if (!active) return;
        e.preventDefault();
        const pos = getPos(e);
        updatePickerFromHSV(pickerHSV.h, pos.x, 1 - pos.y);
    }

    function onPointerUp(e) {
        active = false;
        pickerContainer.removeEventListener('pointermove', onPointerMove);
        pickerContainer.removeEventListener('pointerup', onPointerUp);
        pickerContainer.removeEventListener('pointercancel', onPointerUp);
    }

    pickerContainer.addEventListener('pointerdown', onPointerDown);
}

function setupHueDrag() {
    let active = false;

    function getPos(e) {
        const rect = hueContainer.getBoundingClientRect();
        const clientY = e.clientY !== undefined ? e.clientY : e.pageY;
        let y = (clientY - rect.top) / rect.height;
        y = Math.min(1, Math.max(0, y));
        return y;
    }

    function onPointerDown(e) {
        e.preventDefault();
        active = true;
        const y = getPos(e);
        updatePickerFromHSV(y * 360, pickerHSV.s, pickerHSV.v);
        hueContainer.setPointerCapture(e.pointerId);
        hueContainer.addEventListener('pointermove', onPointerMove);
        hueContainer.addEventListener('pointerup', onPointerUp);
        hueContainer.addEventListener('pointercancel', onPointerUp);
    }

    function onPointerMove(e) {
        if (!active) return;
        e.preventDefault();
        const y = getPos(e);
        updatePickerFromHSV(y * 360, pickerHSV.s, pickerHSV.v);
    }

    function onPointerUp(e) {
        active = false;
        hueContainer.removeEventListener('pointermove', onPointerMove);
        hueContainer.removeEventListener('pointerup', onPointerUp);
        hueContainer.removeEventListener('pointercancel', onPointerUp);
    }

    hueContainer.addEventListener('pointerdown', onPointerDown);
}

setupPickerDrag();
setupHueDrag();

// ---- RGB 滑块事件 ----
function handlePickerRGB() {
    const r = parseInt(rSlider.value);
    const g = parseInt(gSlider.value);
    const b = parseInt(bSlider.value);
    const hsv = RGBtoHSV(r, g, b);
    updatePickerFromHSV(hsv.h, hsv.s, hsv.v);
}
rSlider.addEventListener('input', handlePickerRGB);
gSlider.addEventListener('input', handlePickerRGB);
bSlider.addEventListener('input', handlePickerRGB);

function handlePickerRGBBlur(e) {
    const input = e.target;
    let val = parseFloat(input.value);
    let newVal = val;
    if (isNaN(val)) {
        if (input === rVal) newVal = parseInt(rSlider.value);
        else if (input === gVal) newVal = parseInt(gSlider.value);
        else if (input === bVal) newVal = parseInt(bSlider.value);
    } else {
        newVal = Math.abs(val);
        newVal = Math.floor(newVal);
        newVal = Math.min(255, newVal);
    }
    input.value = newVal;
    let r = parseInt(rVal.value);
    let g = parseInt(gVal.value);
    let b = parseInt(bVal.value);
    const hsv = RGBtoHSV(r, g, b);
    updatePickerFromHSV(hsv.h, hsv.s, hsv.v);
}
rVal.addEventListener('blur', handlePickerRGBBlur);
gVal.addEventListener('blur', handlePickerRGBBlur);
bVal.addEventListener('blur', handlePickerRGBBlur);

function handlePickerRGBKeydown(e) { if (e.key === 'Enter') e.target.blur(); }
rVal.addEventListener('keydown', handlePickerRGBKeydown);
gVal.addEventListener('keydown', handlePickerRGBKeydown);
bVal.addEventListener('keydown', handlePickerRGBKeydown);

hexCodeInput.addEventListener('blur', function(e) {
    if (pickerUpdating) return;
    let val = e.target.value.trim();
    let hexStr = val.replace(/^#/, '');
    const match = hexStr.match(/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
    if (match) {
        let hex = match[1];
        if (hex.length === 3) { hex = hex.split('').map(c => c + c).join(''); }
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const hsv = RGBtoHSV(r, g, b);
        updatePickerFromHSV(hsv.h, hsv.s, hsv.v);
    } else {
        e.target.value = pickerLastValidHex;
    }
});
hexCodeInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') e.target.blur();
});

// ---------- 弹窗控制 ----------
function openPicker(target, stopIndex = -1) {
    return new Promise((resolve) => {
        pickerTarget = target;
        pickerStopIndex = stopIndex;
        pickerResolve = resolve;

        let currentHex = '#ffffff';
        if (target === 'single') currentHex = state.singleColor;
        else if (target === 'start') currentHex = state.startColor;
        else if (target === 'end') currentHex = state.endColor;
        else if (target === 'stop' && stopIndex >= 0) {
            currentHex = state.stopColors[stopIndex] || '#888888';
        }

        setPickerColor(currentHex);
        pickerModal.classList.add('open');
    });
}

function closePicker() {
    pickerModal.classList.remove('open');
}

function confirmPicker() {
    const hex = pickerLastValidHex;
    if (pickerResolve) {
        pickerResolve(hex);
        pickerResolve = null;
    }
    closePicker();
}

function cancelPicker() {
    if (pickerResolve) {
        pickerResolve(null);
        pickerResolve = null;
    }
    closePicker();
}

pickerConfirm.addEventListener('click', confirmPicker);
pickerCancel.addEventListener('click', cancelPicker);

pickerModal.addEventListener('mousedown', function(e) {
    if (e.target === this) cancelPicker();
});

document.addEventListener('keydown', function(e) {
    if (!pickerModal.classList.contains('open')) return;
    if (e.key === 'Enter') { e.preventDefault(); confirmPicker(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelPicker(); }
});