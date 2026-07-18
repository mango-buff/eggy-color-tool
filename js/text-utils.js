// ================================================================
// 文本工具 (text-utils.js)
// ================================================================

function splitText4(str) {
    const len = str.length;
    if (len === 0) return ['', '', '', ''];
    const base = Math.floor(len / 4);
    const rem = len % 4;
    const parts = [];
    let idx = 0;
    for (let i = 0; i < 4; i++) {
        let size = base + (i < rem ? 1 : 0);
        if (i === 3) size = len - idx;
        parts.push(str.slice(idx, idx + size));
        idx += size;
    }
    if (parts[3] === '' && len > 0) {
        if (parts[2].length > 0) { parts[3] = parts[2].slice(-1); parts[2] = parts[2].slice(0, -1); }
        else if (parts[1].length > 0) { parts[3] = parts[1].slice(-1); parts[1] = parts[1].slice(0, -1); }
        else if (parts[0].length > 0) { parts[3] = parts[0].slice(-1); parts[0] = parts[0].slice(0, -1); }
    }
    return parts;
}