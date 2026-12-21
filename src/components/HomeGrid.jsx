'use client';

// Keep all cards in the static HTML and apply URL filters after hydration.
import { useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { CATEGORY_LABEL } from '../lib/categories.js';
import { normalizeText, stripMarks } from '../lib/search.js';
import { PER_PAGE } from '../lib/paging.js';
import Pagination from './Pagination.jsx';
import { Library } from './Library.jsx';
import MovieCard from './MovieCard.jsx';

const CATS = ['all', ...Object.keys(CATEGORY_LABEL)];
const fmt = (n) => n.toLocaleString('en-US');

export default function HomeGrid({ entries }) {
    const [q, setQ] = useState('');
    const [cat, setCat] = useState('all');
    const [year, setYear] = useState('');
    const [page, setPage] = useState(1);
    const [ready, setReady] = useState(false);   // suppresses replaceState during URL hydration
    const barRef = useRef(null);

    useEffect(() => {
        const sp = new URLSearchParams(window.location.search);
        const urlCat = sp.get('cat');
        const urlYear = sp.get('year');
        const urlPage = parseInt(sp.get('page') || '1', 10);
        const urlQ = sp.get('q');
        if (urlCat && CATS.includes(urlCat)) setCat(urlCat);
        if (urlYear) setYear(urlYear);
        if (urlPage > 1) setPage(urlPage);
        if (urlQ) setQ(urlQ);
        setReady(true);

        const onSearch = (e) => {
            setQ(e.detail || '');
            setPage(1);
            // Analytics (plan item #8): what people look for but may not find
            if (e.detail && e.detail.trim().length > 1) track('search_used', { q: e.detail.trim().slice(0, 40) });
        };
        window.addEventListener('dm:search', onSearch);
        return () => window.removeEventListener('dm:search', onSearch);
    }, []);

    // Keep the address bar shareable/refreshable without spamming history.
    useEffect(() => {
        if (!ready) return;
        const sp = new URLSearchParams(window.location.search);
        cat === 'all' ? sp.delete('cat') : sp.set('cat', cat);
        year ? sp.set('year', year) : sp.delete('year');
        page > 1 ? sp.set('page', String(page)) : sp.delete('page');
        // ?q= makes the search shareable and backs the WebSite SearchAction
        q ? sp.set('q', q) : sp.delete('q');
        const qs = sp.toString();
        window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
    }, [cat, year, page, ready, q]);

    const years = useMemo(
        () => [...new Set(entries.map((m) => m.year).filter(Boolean))].sort((a, b) => b - a),
        [entries],
    );

    // Cross-script search index: Thai queries now match Lao titles (and back).
    const searchIndex = useMemo(() => {
        const idx = new Map();
        for (const m of entries) {
            const full = normalizeText(m.title);
            idx.set(m.id, { full, loose: stripMarks(full) });
        }
        return idx;
    }, [entries]);

    const base = useMemo(() => {
        const nq = normalizeText(q);
        const nqLoose = stripMarks(nq);
        return entries.filter((m) => {
            if (year && m.year !== year) return false;
            if (!nq) return true;
            const t = searchIndex.get(m.id);
            return !!t && (t.full.includes(nq) || t.loose.includes(nqLoose));
        });
    }, [entries, year, q, searchIndex]);
    const counts = useMemo(() => {
        const c = { all: base.length };
        for (const k of CATS.slice(1)) c[k] = 0;
        for (const m of base) if (c[m.category] !== undefined) c[m.category]++;
        return c;
    }, [base]);

    const filtered = useMemo(
        () => (cat === 'all' ? base : base.filter((m) => m.category === cat)),
        [base, cat],
    );

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const cur = Math.min(page, totalPages);
    const currentItems = filtered.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);
    const visible = new Set(currentItems);
    // Pagination renders real links (crawlable, shareable, works without JS) for
    // the unfiltered catalog; a filter/search can only page client-side.
    const plain = !q.trim() && cat === 'all' && !year;

    const scrollToBar = () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const top = barRef.current ? barRef.current.getBoundingClientRect().top + window.scrollY : 0;
        window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    };
    const goPage = (n) => {
        setPage(n);
        scrollToBar();
    };
    const setCatAndReset = (k) => { setCat(k); setPage(1); scrollToBar(); };
    // Clear every filter (and the header search box, which listens to dm:search).
    const resetFilters = () => {
        setQ('');
        setCat('all');
        setYear('');
        setPage(1);
        window.dispatchEvent(new CustomEvent('dm:search', { detail: '' }));
        scrollToBar();
    };
    return (
        <div className="catalog-wrap">
            <Library entries={entries} />
            <div className="filter-bar" ref={barRef}>
                <div className="chip-list" role="tablist" aria-label="ໝວດໝູ່ (หมวดหมู่)">
                    {CATS.map((k) => (
                        <button
                            key={k}
                            role="tab"
                            aria-selected={cat === k}
                            className={`chip${cat === k ? ' cur' : ''}`}
                            onClick={() => setCatAndReset(k)}
                        >
                            {k === 'all' ? 'ທັງໝົດ (ทั้งหมด)' : CATEGORY_LABEL[k]}
                            <span className="cnt">{fmt(counts[k] || 0)}</span>
                        </button>
                    ))}
                </div>
                <div className="bar-right">
                    <label className="year-wrap">
                        <span className="visually-hidden">ປີ (ปี)</span>
                        <select className="year-select" value={year} onChange={(e) => { setYear(e.target.value); setPage(1); scrollToBar(); }}>
                            <option value="">ທຸກປີ (ทุกปี)</option>
                            {years.map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </label>
                    <span className="result-info" aria-live="polite">
                        {q ? `ພົບ (พบ) ${fmt(filtered.length)} ເລື່ອງ` : `${fmt(filtered.length)} ເລື່ອງ`}
                    </span>
                    <button
                        type="button"
                        className="random-btn"
                        title="ສຸ່ມໜັງ (สุ่มหนัง)"
                        onClick={() => {
                            if (!currentItems.length) return;
                            const pick = currentItems[Math.floor(Math.random() * currentItems.length)];
                            window.location.href = `/movie/${pick.slug}/`;
                        }}
                    >
                        <i className="fas fa-shuffle" aria-hidden="true"></i>{' '}
                        <span>ສຸ່ມໜັງ (สุ่มหนัง)</span>
                    </button>
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="grid-empty">
                    <p className="ge-title">ບໍ່ພົບໜັງທີ່ຄົ້ນຫາ (ไม่พบหนังที่ค้นหา)</p>
                    <p className="ge-sub">
                        ລອງຄຳອື່ນ ຫຼື ເລືອກໝວດໃໝ່ (ลองคำอื่น หรือเลือกหมวดใหม่) — ຄົ້ນຫາໄດ້ທັງພາສາໄທ ແລະ ລາວ
                    </p>
                    <button type="button" className="chip cur ge-reset" onClick={resetFilters}>
                        ລ້າງຕົວກອງ (ล้างตัวกรอง)
                    </button>
                    <p className="ge-suggest-title">ໜັງແນະນຳ ລອງເບິ່ງ (หนังแนะนำ ลองดู)</p>
                    <div className="rel-grid">
                        {entries.slice(-6).reverse().map((m) => (
                            <a key={m.id} className="rel-card" href={`/movie/${m.slug}/`}>
                                <img src={m.poster} alt={m.title} width={252} height={378} loading="lazy" />
                                <span>{m.title}</span>
                            </a>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="movie-grid" id="grid">
                    {entries.map((m) => (
                        <MovieCard key={m.id} m={m} hidden={!visible.has(m)} />
                    ))}
                </div>
            )}

            <Pagination current={cur} total={totalPages} onPage={plain ? undefined : goPage} />
        </div>
    );
}
