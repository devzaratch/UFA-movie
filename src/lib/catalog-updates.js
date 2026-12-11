// Dates describe when a change was observed in the catalog, in local site time.
export function siteDate(time = new Date()) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok' }).format(time);
}

export function catalogSnapshot(movies, deadIds) {
    return {
        episodes: Object.fromEntries(movies.map(m => [m.id, m.episodes?.length || 0])),
        dead: [...deadIds],
    };
}

export function updateHistory(previous, current, history, date) {
    const oldDead = new Set(previous.dead);
    const dead = new Set(current.dead);
    const groups = { added: [], episodes: [], restored: [] };
    for (const [id, count] of Object.entries(current.episodes).reverse()) {
        const before = previous.episodes[id];
        if (before === undefined) groups.added.push({ id, date });
        else if (count > before) groups.episodes.push({ id, date, count: count - before });
        if (oldDead.has(id) && !dead.has(id)) groups.restored.push({ id, date });
    }
    for (const key of Object.keys(groups)) {
        const seen = new Set();
        groups[key] = [...groups[key], ...history[key]].filter(event => {
            if (seen.has(event.id)) return false;
            seen.add(event.id);
            return true;
        });
    }
    return groups;
}
