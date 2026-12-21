'use client';

// Player + pre-roll ad system, ported from the old vanilla play.html script.
// The movie entry is passed as a prop (build-time data), the CDN libraries
// (hls.js, Artplayer) are injected at runtime and awaited before init.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ListButtons } from './Library.jsx';
import { RESUME, progress, readMap, updateList } from '../lib/viewer.js';
import { track } from '@vercel/analytics';
import { WORKER_BASE } from '../data/site-info.js';
import { AD_CONFIG, activeAds } from '../data/ads.js';

// Pre-roll ads come from src/data/ads.js (edit campaigns there, not here).
const ADS = activeAds();
const SKIP_SECONDS = AD_CONFIG.skipSeconds;

const STREAM_PROXY = WORKER_BASE + '/stream/';
const withProxy = (url) => {
    try {
        return new URL(url).hostname.endsWith('vdohls.com')
            ? STREAM_PROXY + '?u=' + encodeURIComponent(url)
            : url;
    } catch {
        return url;
    }
};

const scripts = new Map();
function loadScript(src) {
    if (!scripts.has(src)) {
        scripts.set(src, new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => {
                scripts.delete(src);
                script.remove();
                reject(new Error('Player library unavailable'));
            };
            document.body.appendChild(script);
        }));
    }
    return scripts.get(src);
}

function NextPanel({ children }) {
    const [target, setTarget] = useState(null);
    useEffect(() => {
        const sync = () => {
            const el = document.fullscreenElement;
            setTarget(el?.querySelector('video') ? el : null);
        };
        sync();
        document.addEventListener('fullscreenchange', sync);
        return () => document.removeEventListener('fullscreenchange', sync);
    }, []);
    return target ? createPortal(children, target) : children;
}

function applyQuality(hls, choice) {
    if (!hls?.levels.length) return;
    // The source may offer different levels on each episode.
    const lowest = hls.levels.reduce((min, level, i, all) =>
        level.bitrate < all[min].bitrate ? i : min, 0);
    hls.nextLevel = choice === 'save' ? lowest :
        hls.levels.findIndex(level => level.height === Number(choice));
}

export default function Player({ movie, poster }) {
    const m = movie.type === 'series' && !movie.episodes?.length
        ? { ...movie, type: 'movie' }
        : movie;

    const artRef = useRef(null);
    const hlsRef = useRef(null);
    const adVideoRef = useRef(null);
    const [adIndex, setAdIndex] = useState(0);
    const [adsDone, setAdsDone] = useState(ADS.length === 0);
    const [timeLeft, setTimeLeft] = useState(SKIP_SECONDS);
    const [activeEp, setActiveEp] = useState(0);
    const [initError, setInitError] = useState(null);
    const [playError, setPlayError] = useState(false);
    // Reinitialize the media source on retry or episode change.
    const [reloadKey, setReloadKey] = useState(0);
    const AUTO_NEXT_KEY = 'bn:autonext';
    const NEXT_SECONDS = 10;
    const quality = useRef('auto');
    const playOnReady = useRef(false);
    const [choice, setChoice] = useState('auto');
    const [heights, setHeights] = useState([]);
    const [qualityHint, setQualityHint] = useState('');
    const [native, setNative] = useState(false);
    const [autoNext, setAutoNext] = useState(true);
    const [nextIn, setNextIn] = useState(0);
    const nextTimerRef = useRef(null);
    const autoNextRef = useRef(true);

    const activeEpRef = useRef(null);
    const dismissed = useRef(false);

    // Remember the auto-play preference (default on).
    useEffect(() => {
        try {
            quality.current = localStorage.getItem('bn:quality') || 'auto';
            setChoice(quality.current);
            const stored = localStorage.getItem(AUTO_NEXT_KEY);
            const on = stored === null ? true : stored === '1';
            setAutoNext(on);
            autoNextRef.current = on;
        } catch {}
    }, []);

    const setAutoNextPref = (on) => {
        setAutoNext(on);
        autoNextRef.current = on;
        try { localStorage.setItem(AUTO_NEXT_KEY, on ? '1' : '0'); } catch {}
        dismissed.current = !on;
        if (!on) cancelNext();
    };

    // Countdown to the next episode; cancelling is one click away.
    const cancelNext = () => {
        if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
        setNextIn(0);
    };

    const startNextCountdown = (next) => {
        cancelNext();
        const startedAt = Date.now();
        setNextIn(NEXT_SECONDS);
        nextTimerRef.current = setInterval(() => {
            const left = NEXT_SECONDS - Math.floor((Date.now() - startedAt) / 1000);
            if (left <= 0) {
                cancelNext();
                playEpisode(next, true);
            } else {
                setNextIn(left);
            }
        }, 250);
    };

    const destroyHls = () => {
        if (hlsRef.current) {
            try { hlsRef.current.destroy(); } catch {}
            hlsRef.current = null;
        }
    };

    // Load CDN libs + create the player once per entry (and on manual retry)
    useEffect(() => {
        let disposed = false;
        let detach;
        setHeights([]);
        setQualityHint('');
        Promise.all([
            loadScript('https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js'),
            loadScript('https://cdn.jsdelivr.net/npm/artplayer@5/dist/artplayer.js'),
        ])
            .then(() => {
                if (disposed) return;
                if (!window.Artplayer || !window.Hls) throw new Error('Player library unavailable');
                const saved = readMap(RESUME)[m.id];
                const ep = activeEpRef.current ?? (m.type === 'series' && Number.isInteger(saved?.ep) && m.episodes[saved.ep] ? saved.ep : 0);
                activeEpRef.current = ep;
                setActiveEp(ep);
                const art = new window.Artplayer({
                    container: '.artplayer-app',
                    url: withProxy(m.type === 'series' ? m.episodes[ep].url : m.url),
                    type: 'm3u8',
                    setting: true,
                    fullscreen: true,
                    pip: true,
                    customType: {
                        m3u8(video, url) {
                            if (disposed) return;
                            const fail = () => {
                                if (disposed) return;
                                destroyHls();
                                cancelNext();
                                setPlayError(true);
                            };
                            if (!window.Hls.isSupported()) {
                                if (!video.canPlayType('application/vnd.apple.mpegurl')) return fail();
                                video.onerror = fail;
                                video.src = url;
                                setNative(true);
                                return;
                            }
                            const hls = new window.Hls({ startLevel: quality.current === 'save' ? 0 : -1 });
                            hlsRef.current = hls;
                            hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
                                if (disposed || hls !== hlsRef.current) return;
                                const heights = [...new Set(hls.levels.map(l => l.height).filter(Boolean))];
                                setHeights(heights.sort((a, b) => a - b));
                                if (heights.length < 2) setQualityHint(heights.length ? 'ต้นทางมีเพียง ' + heights[0] + 'p' : 'ต้นทางไม่ระบุความละเอียด');
                                applyQuality(hls, quality.current);
                            });
                            hls.on(window.Hls.Events.ERROR, (_, data) => {
                                if (data.fatal && hls === hlsRef.current) fail();
                            });
                            hls.loadSource(url);
                            hls.attachMedia(video);
                        },
                    },
                });
                artRef.current = art;
                const video = art.video;
                let ended = false;
                let preview = 0;
                dismissed.current = false;
                let lastSave = 0;
                let ready = false;
                const save = () => {
                    const t = video.currentTime;
                    if (!ready || ended || disposed || video.ended || t < 1 || video.seeking || activeEpRef.current !== ep) return;
                    lastSave = Date.now();
                    progress(m.id, { ep, t, duration: video.duration });
                };
                const hasNext = m.type === 'series' && !!m.episodes[ep + 1];
                art.once('video:loadedmetadata', () => {
                    if (disposed) return;
                    if (saved?.ep === ep && saved.t > 0 && saved.t < video.duration) {
                        video.currentTime = saved.t;
                    }
                    ready = true;
                });
                art.once('video:canplay', () => {
                    if (!disposed && playOnReady.current && !document.getElementById('adLayer')) {
                        playOnReady.current = false;
                        video.play().catch(() => {});
                    }
                });
                art.on('video:play', () => {
                    if (ended) {
                        ended = false;
                        dismissed.current = false;
                        cancelNext();
                    }
                });
                art.once('video:playing', () => {
                    track('play_started', { movie: m.id, category: m.category, type: m.type || 'movie' });
                });
                art.on('video:timeupdate', () => {
                    if (!video.paused && Date.now() - lastSave >= 5000) save();
                    if (!hasNext || !autoNextRef.current || ended || video.seeking) return;
                    const remaining = Math.ceil(video.duration - video.currentTime);
                    if (remaining > NEXT_SECONDS) dismissed.current = false;
                    if (remaining > 0 && !dismissed.current) {
                        const seconds = remaining <= NEXT_SECONDS ? remaining : 0;
                        if (preview !== seconds) setNextIn(seconds);
                        preview = seconds;
                    }
                });
                art.on('video:pause', save);
                art.on('video:seeked', save);
                window.addEventListener('pagehide', save);
                detach = () => {
                    window.removeEventListener('pagehide', save);
                    video.onerror = null;
                };
                art.on('video:ended', () => {
                    if (disposed || ended || activeEpRef.current !== ep) return;
                    ended = true;
                    if (hasNext) {
                        progress(m.id, { ep: ep + 1, t: 0 });
                        if (!autoNextRef.current || dismissed.current) return;
                        if (preview) playEpisode(ep + 1, true);
                        else startNextCountdown(ep + 1);
                    } else {
                        progress(m.id, null);
                        updateList(m.id, 'watched', true);
                    }
                });
            })
            .catch((err) => !disposed && setInitError(err.message));
        return () => {
            disposed = true;
            detach?.();
            cancelNext();
            destroyHls();
            // destroy(false) keeps the .artplayer-app container div so a
            // re-init (retry) can rebuild into it.
            if (artRef.current) {
                try { artRef.current.destroy(false); } catch {}
                artRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [movie.id, reloadKey]);

    // Skip timer for the current ad
    useEffect(() => {
        if (adsDone) return;
        setTimeLeft(SKIP_SECONDS);
        const t = setInterval(() => {
            setTimeLeft((left) => {
                if (left <= 1) { clearInterval(t); return 0; }
                return left - 1;
            });
        }, 1000);
        return () => clearInterval(t);
    }, [adIndex, adsDone]);

    const switchAd = () => {
        adVideoRef.current.pause();
        adVideoRef.current.currentTime = 0;

        if (adIndex < ADS.length - 1) {
            setAdIndex(adIndex + 1);
        } else {
            setAdsDone(true);
            const art = artRef.current;
            if (art) art.video.play().catch(() => {});
            else playOnReady.current = true;
        }
    };

    // Custom analytics events (plan item #8): tells us which titles and
    // campaigns actually get watched, so replacement streams go to the titles
    // people want first.
    const skipAd = () => {
        track('ad_skipped', { slot: ADS[adIndex]?.id || 'none', movie: m.id });
        switchAd();
    };
    const clickAd = () => {
        track('ad_click', { slot: ADS[adIndex]?.id || 'none', movie: m.id });
    };

    const playEpisode = (i, auto = false) => {
        const art = artRef.current;
        if (!art || !m.episodes[i] || i === activeEpRef.current) return;
        cancelNext();
        setPlayError(false);
        activeEpRef.current = i;
        playOnReady.current = true;
        progress(m.id, { ep: i, t: 0 });
        setActiveEp(i);
        setReloadKey(k => k + 1);
        track(auto ? 'auto_next_played' : 'episode_selected', { movie: m.id, ep: i });
        if (!auto) document.querySelector('.player-container')?.scrollIntoView({ behavior: 'smooth' });
    };

    const retry = () => {
        setPlayError(false);
        setInitError(null);
        playOnReady.current = true;
        setReloadKey((k) => k + 1);
    };

    const currentAd = ADS[adIndex];
    const autoNextControl = (
        <>
            <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNextPref(e.target.checked)} />
            {' '}ຫຼິ້ນຕອນຕໍ່ໄປອັດຕະໂນມັດ (เล่นตอนถัดไปอัตโนมัติ)
        </>
    );

    return (
        <>
            <div className="player-container">
                {!adsDone && (
                    <section id="adLayer" className="ad-layer">
                        <div className="ad-count">ໂຄສະນາ: {adIndex + 1}/{ADS.length}</div>
                        <video
                            id="adVideo"
                            ref={adVideoRef}
                            autoPlay
                            onEnded={switchAd}
                            key={currentAd.src}
                        >
                            <source src={currentAd.src} type="video/mp4" />
                        </video>
                        <a href={currentAd.link} target="_blank" rel="noreferrer" className="btn-reg" onClick={clickAd}>{currentAd.label || 'ສະໝັກສະມາຊິກ'}</a>
                        <button
                            id="skipBtn"
                            className={`btn-skip${timeLeft === 0 ? ' ready' : ''}`}
                            disabled={timeLeft > 0}
                            onClick={skipAd}
                        >
                            {timeLeft > 0
                                ? <>ລໍຖ້າ... <span id="timer">{timeLeft}</span></>
                                : (adIndex < ADS.length - 1 ? 'ຂ້າມໄປຄິບຖັດໄປ' : 'ຂ້າມໂຄສະນາເພື່ອເບິ່ງໜັງ')}
                        </button>
                    </section>
                )}

                <div className="artplayer-app"></div>
                {nextIn > 0 && (
                    <NextPanel>
                    <div className="next-ep" role="status" aria-live="polite" onClick={e => e.stopPropagation()}>
                        <img src={poster} alt="" width="52" height="78" />
                        <p className="next-ep-title">
                            ຕອນຕໍ່ໄປ (ตอนต่อไป) ໃນ {nextIn} ວິນາທີ
                            {m.episodes && m.episodes[activeEp + 1]
                                ? <> — <strong>{m.episodes[activeEp + 1].title}</strong></>
                                : null}
                        </p>
                        <div className="next-ep-actions">
                            <button type="button" className="next-ep-play" onClick={() => playEpisode(activeEp + 1, true)}>
                                <i className="fas fa-play" aria-hidden="true"></i> ເບິ່ງຕອນນີ້ (เล่นเลย)
                            </button>
                            <button type="button" className="next-ep-cancel" onClick={() => { dismissed.current = true; cancelNext(); }}>
                                ຍົກເລີກ (ยกเลิก)
                            </button>
                        </div>
                        <label className="next-ep-auto">{autoNextControl}</label>
                    </div>
                    </NextPanel>
                )}
                {(initError || playError) && (
                    <div className="retry-row">
                        <span role="alert">ໂຫຼດວິດີໂອບໍ່ໄດ້ (โหลดวิดีโอไม่ได้)</span>
                        <button type="button" className="retry-btn" onClick={retry}>
                            <i className="fas fa-rotate-right" aria-hidden="true"></i>{' '}
                            ລອງໂຫຼດໃໝ່ (ลองโหลดใหม่)
                        </button>
                    </div>
                )}
            </div>

            <div className="view-controls">
                <label>
                    ຄຸນນະພາບ (คุณภาพ){' '}
                    <select className="stream-quality" value={heights.includes(Number(choice)) ? choice : choice === 'save' ? 'save' : 'auto'}
                        disabled={native || heights.length < 2}
                        onChange={event => {
                            const value = event.target.value;
                            quality.current = value;
                            setChoice(value);
                            applyQuality(hlsRef.current, value);
                            try { localStorage.setItem('bn:quality', value); } catch {}
                        }}>
                        <option value="auto">ອັດຕະໂນມັດ (อัตโนมัติ)</option>
                        <option value="save">ປະຢັດເນັດ (ประหยัดเน็ต)</option>
                        {heights.map(h => <option key={h} value={h}>{h}p</option>)}
                    </select>
                </label>
                {native ? <small>เบราว์เซอร์ปรับคุณภาพอัตโนมัติ</small> :
                    heights.length < 2 && <small>{qualityHint}</small>}
            </div>
            <ListButtons id={m.id} />

            {m.type === 'series' && (
                <article className="info-box">
                    {/* title/meta are rendered server-side; only the episode picker needs interactivity */}
                    <div className="ep-list">
                        <p><i className="fas fa-list"></i> ເລືອກຕອນເບິ່ງ (เลือกตอน):</p>
                        <label className="auto-next-toggle">{autoNextControl}</label>
                        <div className="ep-tabs">
                            {/* real buttons: keyboard/screen-reader operable (class kept for verify-build) */}
                            {m.episodes.map((ep, i) => (
                                <button
                                    type="button"
                                    key={i}
                                    className={`ep-btn${i === activeEp ? ' active' : ''}`}
                                    onClick={() => playEpisode(i)}
                                >
                                    {ep.title}
                                </button>
                            ))}
                        </div>
                    </div>
                </article>
            )}
        </>
    );
}
