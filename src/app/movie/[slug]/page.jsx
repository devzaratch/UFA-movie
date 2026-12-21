// Per-title player page: /movie/<slug>/ — one static page per entry, generated at build time.
import Header from '../../../components/Header.jsx';
import Sidebar from '../../../components/Sidebar.jsx';
import Footer from '../../../components/Footer.jsx';
import Player from '../../../components/Player.jsx';
import { movieDatabase } from '../../../data/movies.js';
import { DEAD_IDS } from '../../../data/dead-links.js';
import { DUPLICATE_TO_CANONICAL } from '../../../data/duplicates.js';
import { slugify } from '../../../lib/slug.js';
import { posterFor } from '../../../lib/posters.js';
import { CATEGORY_LABEL } from '../../../lib/categories.js';
import { ogFor } from '../../../lib/og.js';
import { categoryOf } from '../../../lib/category.js';
import { relatedFor } from '../../../lib/related.js';
import { ratingOf } from '../../../lib/rating.js';
import { SITE } from '../../sitemap.js';
import AdBanner from '../../../components/AdBanner.jsx';
import ShareRow from '../../../components/ShareRow.jsx';
import ReportButton from '../../../components/ReportButton.jsx';
import { notFound } from 'next/navigation';

const bySlug = new Map(movieDatabase.map(m => [slugify(m.id, m.title), m]));
const byId = new Map(movieDatabase.map(m => [m.id, m]));

function findMovie(rawSlug) {
    if (!rawSlug) return null;
    const variants = new Set([rawSlug]);
    try { variants.add(decodeURIComponent(rawSlug)); } catch {}
    try { variants.add(encodeURI(rawSlug)); } catch {}
    for (const value of [...variants]) variants.add(value.normalize('NFC'));
    for (const value of variants) {
        if (bySlug.has(value)) return bySlug.get(value);
    }
    // Old links may retain a previous title but still have a stable ID suffix.
    return byId.get(rawSlug.match(/-([ms]\d+)$/)?.[1]) ?? null;
}

export function generateStaticParams() {
    return Array.from(bySlug.keys(), slug => ({ slug }));
}

function SynopsisCredit({ source, type }) {
    if (!source) return null;
    const [provider, id] = source.split('-');
    const series = type === 'series';
    const dataset = provider === 'daily' ? 'alanvourch/tmdb-movies-daily-updates'
        : series ? 'asaniczka/full-tmdb-tv-shows-dataset-2023-150k-shows'
        : 'asaniczka/tmdb-movies-dataset-2023-930k-movies';
    return (
        <small className="synopsis-credit" lang="lo">
            ແປ ແລະ ຫຍໍ້ດ້ວຍລະບົບອັດຕະໂນມັດຈາກ{' '}
            {provider === 'tvmaze' ? <>
                <a href={`https://www.tvmaze.com/shows/${id}`}>TVmaze</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
            </> : <>
                <a href={`https://www.themoviedb.org/${series ? 'tv' : 'movie'}/${id}`}>TMDB</a> · <a href={`https://www.kaggle.com/datasets/${dataset}`}>{dataset.split('/')[0]}</a>
                {' · '}{provider === 'daily' ? <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0</a> : <a href="https://opendatacommons.org/licenses/by/1-0/">ODC-By</a>}
            </>}
        </small>
    );
}

function searchCopy(m) {
    const quality = m.quality ? ' ' + m.quality : '';
    if (m.type === 'series') {
        const episodes = m.episodes?.length || 0;
        return {
            title: `ເບິ່ງຊີຣີ ${m.title} | BOENGNANG`,
            description: m.synopsis || `ເບິ່ງຊີຣີ ${m.title} ອອນໄລນ໌. ມີ ${episodes} ຕອນໃນລາຍການ ເລືອກຕອນທີ່ຢາກເບິ່ງໄດ້ທີ່ BOENGNANG.`,
        };
    }
    return {
        title: `ເບິ່ງໜັງ ${m.title}${quality} | BOENGNANG`,
        description: m.synopsis || `ເບິ່ງ ${m.title} ອອນໄລນ໌ທີ່ BOENGNANG ແລະ ເລືອກໜັງເລື່ອງອື່ນຈາກລາຍການແນະນຳ.`,
    };
}

export async function generateMetadata({ params }) {
    const m = findMovie((await params).slug);
    if (!m) return { title: 'BOENGNANG' };
    const { title, description } = searchCopy(m);
    const canonical = byId.get(DUPLICATE_TO_CANONICAL[m.id]) ?? m;
    const canonicalUrl = `${SITE}/movie/${slugify(canonical.id, canonical.title)}/`;
    const dead = DEAD_IDS.has(m.id);
    return {
        title,
        description,
        robots: dead ? { index: false, follow: true } : { index: true },
        // canonical + per-title og:image (poster)
        alternates: { canonical: canonicalUrl },
        openGraph: {
            title,
            description,
            images: [{ url: ogFor(m), width: 1200, height: 630 }],
            type: m.type === 'series' ? 'video.tv_show' : 'video.movie',
        },
    };
}

export default async function MoviePage({ params }) {
    const m = findMovie((await params).slug);

    if (!m) notFound();

    const { description } = searchCopy(m);
    const mcat = categoryOf(m);
    const categoryUrl = `/category/${mcat === 'serie' ? 'series' : mcat}/`;
    const catLabel = CATEGORY_LABEL[mcat] || mcat;
    const canonMovie = byId.get(DUPLICATE_TO_CANONICAL[m.id]);
    const moviePath = `/movie/${slugify(m.id, m.title)}/`;
    const movieUrl = SITE + moviePath;
    // JSON-LD needs absolute urls (local posters are stored as "/posters/x.webp").
    const abs = (u) => (/^https?:\/\//i.test(u || '') ? u : `${SITE}${u || ''}`);
    const schema = {
        "@context": "https://schema.org",
        "@type": m.type === 'series' ? "TVSeries" : "Movie",
        "name": m.title,
        "image": abs(posterFor(m)),
        "description": description,
        "url": movieUrl,
    };
    const streamUrl = m.type === 'series' ? m.episodes?.[0]?.url : m.url;
    const yearMatch = m.title.match(/\((\d{4})\)/);
    const videoSchema = (!DEAD_IDS.has(m.id) && streamUrl) ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": `${m.title} (${m.quality || 'HD'})`,
        "description": description,
        "thumbnailUrl": [schema.image],
        "uploadDate": `${yearMatch ? yearMatch[1] : '2025'}-01-01T00:00:00+07:00`,
        "contentUrl": streamUrl,
        "embedUrl": movieUrl,
        "inLanguage": ["th", "lo"],
        "isFamilyFriendly": m.category !== 'horror',
        "potentialAction": {
            "@type": "WatchAction",
            "target": movieUrl,
        },
        ...(m.type === 'series'
            ? { "duration": `PT${Math.max(1, m.episodes?.length || 0)}H` }
            : {}),
    } : null;
    // Only real IMDb-style ratings (entry value or TMDB enrichment) get an
    // aggregateRating — never invent one.
    const rating = ratingOf(m);
    if (rating) {
        schema.aggregateRating = {
            "@type": "AggregateRating",
            "ratingValue": rating.toFixed(1),
            "bestRating": "10",
            "worstRating": "1",
        };
    }
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "หน้าแรก", "item": `${SITE}/` },
            { "@type": "ListItem", "position": 2, "name": catLabel, "item": `${SITE}${categoryUrl}` },
            { "@type": "ListItem", "position": 3, "name": m.title },
        ],
    };

    // "Related" is scored at build time (lib/related.js): same category, shared
    // title words (Thai ⇄ Lao), year proximity, type and rating — so two pages
    // in the same category no longer show the same six films.
    const related = relatedFor(m, 12);

    return (
        <>
            {/* keeps the site hidden as the HLS referrer, ported from the old play page */}
            <meta name="referrer" content="no-referrer" />
            <Header />
            <main>
                {/* title bar: title left, breadcrumb right (server-side crawlable) */}
                <div className="title-bar">
                    <a className="tb-title" href={moviePath}>{m.title}</a>
                    <span className="crumbs">
                        <a href="/">หน้าแรก</a> &gt; <a href={categoryUrl}>ดูหนังออนไลน์</a> &gt; <a href={categoryUrl}>{catLabel}</a> &gt; {m.quality || 'HD'}
                    </span>
                </div>

                {DEAD_IDS.has(m.id) && (
                    <div className="dead-note">
                        <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>{' '}
                        ບໍ່ສາມາດເບິ່ງເລື່ອງນີ້ໄດ້ໃນຂະນະນີ້ (ดูเรื่องนี้ไม่ได้ชั่วคราว) — ແຫຼ່ງວິດີໂອໝົດອາຍຸ ພວກເຮົາກຳລັງຫາແຫຼ່ງໃໝ່.
                        ລອງເບິ່ງ <a href="/category/series/">ຊີລີ້ (ซีรีส์)</a> ຫຼື <a href="/category/action/">ແອັກຊັນ (แอคชั่น)</a> ກ່ອນ.
                    </div>
                )}

                {canonMovie && (
                    <div className="dead-note dup-note">
                        <i className="fas fa-circle-info" aria-hidden="true"></i>{' '}
                        ເລື່ອງນີ້ມີຫຼາຍກວ່າໜຶ່ງໜ້າ (เรื่องนี้มีหน้าหลักแล้ว) — ລອງເບິ່ງທີ່{' '}
                        <a href={`/movie/${slugify(canonMovie.id, canonMovie.title)}/`}>{canonMovie.title}</a>{' '}
                        ເພື່ອລິ້ງທີ່ໃໝ່ກວ່າ.
                    </div>
                )}

                <div className="movie-layout">
                    <div className="movie-main">
                        <Player movie={m} poster={posterFor(m)} />

                        <ReportButton movie={m} />

                        <article className="info-box">
                            <h1>{m.title}</h1>
                            <div className="meta-tags">
                                <span><i className="fas fa-video"></i> {m.quality || 'HD'}</span>
                                <span><i className="fas fa-tag"></i> <a href={categoryUrl} style={{ color: '#aaa', textDecoration: 'none' }}>{catLabel}</a></span>
                                {yearMatch && <span><i className="fas fa-calendar-alt"></i> {yearMatch[1]}</span>}
                            </div>
                            {m.synopsis && <p className="synopsis" lang="lo"><strong>ເລື່ອງຫຍໍ້</strong> {m.synopsis}</p>}
                            {m.synopsis && <SynopsisCredit source={m.synopsisSource} type={m.type} />}
                        </article>

                        <AdBanner />
                    </div>

                    <Sidebar
                        movies={related.slice(0, 6)}
                        title="ໜັງທີ່ກ່ຽວຂ້ອງ (หนังแนะนำ)"
                        promoUrl="https://ufasboclubauto.com/register"
                        categoriesFirst
                    />
                </div>
            </main>

            <div className="share-wrap">
                <ShareRow />
            </div>

            <section className="related-section">
                <h2 className="related-title">ໜັງທີ່ກ່ຽວຂ້ອງ (หนังที่เกี่ยวข้อง)</h2>
                <div className="rel-grid">
                    {related.map((r) => (
                        <a className="rel-card" key={r.id} href={`/movie/${r.slug}/`}>
                            <img src={posterFor(r)} alt={r.title} width={252} height={378} loading="lazy" />
                            <div className="rel-t">{r.title}</div>
                        </a>
                    ))}
                </div>
            </section>

            <Footer />

            {[schema, breadcrumbSchema, videoSchema].filter(Boolean).map(item => (
                <script key={item['@type']} type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replaceAll('<', '\\u003c') }} />
            ))}
        </>
    );
}
