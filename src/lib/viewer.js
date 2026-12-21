// Only title IDs, viewer choices and playback times are stored on this device.
export function readMap(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    } catch {}
    return {};
}

function writeMap(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        window.dispatchEvent(new Event(key));
        return true;
    } catch { return false; }
}

export const RESUME = 'bn:resume';
export const LIBRARY = 'bn:library';

export function progress(id, value) {
    const rows = readMap(RESUME);
    delete rows[id];
    if (value) rows[id] = value;
    return writeMap(RESUME, Object.fromEntries(Object.entries(rows).slice(-60)));
}

export function updateList(id, key, on) {
    const rows = readMap(LIBRARY);
    const row = { ...rows[id] };
    if (on) row[key] = true;
    else delete row[key];
    if (on && key === 'watched') delete row.later;
    if (on && key === 'later') delete row.watched;
    delete rows[id];
    if (Object.keys(row).length) rows[id] = row;
    return writeMap(LIBRARY, rows);
}

export function clock(seconds) {
    const t = Math.floor(seconds);
    const pad = n => String(n).padStart(2, '0');
    return (t >= 3600 ? Math.floor(t / 3600) + ':' : '') + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60);
}
