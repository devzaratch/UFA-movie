'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { LIBRARY, RESUME, clock, progress, readMap, updateList } from '../lib/viewer.js';

const lists = {
    favorite: 'ໂປດ (รายการโปรด)',
    later: 'ເບິ່ງພາຍຫຼັງ (ดูภายหลัง)',
    watched: 'ເບິ່ງຈົບແລ້ວ (ดูจบแล้ว)',
};
const tabs = { resume: 'ເບິ່ງຕໍ່ (ดูต่อ)', ...lists };
const LibraryContext = createContext({});

function useRows(key) {
    const [rows, setRows] = useState({});
    useEffect(() => {
        const refresh = () => setRows(readMap(key));
        refresh();
        const events = [key, 'storage', 'pageshow'];
        events.forEach(name => window.addEventListener(name, refresh));
        return () => events.forEach(name => window.removeEventListener(name, refresh));
    }, [key]);
    return rows;
}

export function LibraryProvider({ children }) {
    const rows = useRows(LIBRARY);
    return <LibraryContext.Provider value={rows}>{children}</LibraryContext.Provider>;
}

function toggle(id, key, on) {
    if (!updateList(id, key, on)) {
        window.alert('ບັນທຶກບໍ່ໄດ້ (กรุณาเปิดการจัดเก็บข้อมูลของเบราว์เซอร์)');
    } else if (on && key === 'watched') progress(id, null);
}

export function Heart({ id, title }) {
    const saved = !!useContext(LibraryContext)[id]?.favorite;
    return <button type="button" className="poster-heart" aria-label={lists.favorite + ' ' + title}
        aria-pressed={saved} onClick={() => toggle(id, 'favorite', !saved)}>{saved ? '♥' : '♡'}</button>;
}

export function ListButtons({ id }) {
    const row = useContext(LibraryContext)[id] || {};
    return <div className="list-actions">
        {Object.entries(lists).map(([key, label]) => (
            <button type="button" key={key} aria-pressed={!!row[key]} onClick={() => toggle(id, key, !row[key])}>
                {row[key] ? '✓ ' : '+ '}{label}
            </button>
        ))}
        <a href="/#library">ຄັງຂອງຂ້ອຍ (คลังของฉัน)</a>
    </div>;
}

export function Library({ entries }) {
    const rows = useContext(LibraryContext);
    const resume = useRows(RESUME);
    const [tab, setTab] = useState('resume');
    const byId = new Map(entries.map(m => [m.id, m]));
    const ids = key => Object.keys(key === 'resume' ? resume : rows)
        .filter(id => byId.has(id) && (key === 'resume' ? resume[id] && !rows[id]?.watched : rows[id]?.[key])).reverse();
    return (
        <section id="library" className="viewer-library">
            <h2>ຄັງຂອງຂ້ອຍ <small>คลังของฉัน · บันทึกในเครื่องนี้</small></h2>
            <div className="list-actions">
                {Object.entries(tabs).map(([key, label]) =>
                    <button key={key} type="button" aria-pressed={key === tab} onClick={() => setTab(key)}>
                        {label} · {ids(key).length}
                    </button>)}
            </div>
            {ids(tab).length === 0 ? <p>ຍັງບໍ່ມີລາຍການ · กด ♡ บนโปสเตอร์เพื่อเก็บเรื่องโปรด</p> :
                <div className="viewer-shelf">
                    {ids(tab).map(id => {
                        const m = byId.get(id);
                        const pos = tab === 'resume' && resume[id];
                        return <div className="viewer-item" key={id}>
                            <a href={`/movie/${m.slug}/`}>
                                <img src={m.poster} alt="" loading="lazy" />
                                {pos && <strong>{m.type === 'series' && 'EP ' + (pos.ep + 1) + ' · '}{clock(pos.t)}</strong>}
                                {pos?.duration > 0 && <progress value={pos.t} max={pos.duration} />}
                                <span>{m.title}</span>
                            </a>
                            <button type="button" aria-label={'นำออก ' + m.title}
                                onClick={() => pos ? progress(id, null) : toggle(id, tab, false)}>×</button>
                        </div>;
                    })}
                </div>}
        </section>
    );
}
