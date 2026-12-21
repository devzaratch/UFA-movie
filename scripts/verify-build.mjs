// One-off verification of the exported site in out/ (UTF-8 safe).
import { movieDatabase } from '../src/data/movies.js';
import { slugify } from '../src/lib/slug.js';
import { DUPLICATE_TO_CANONICAL } from '../src/data/duplicates.js';
import { DEAD_IDS } from '../src/data/dead-links.js';
import { categoryPages } from '../src/lib/category-pages.js';
import { catalogEntries } from '../src/lib/catalog.js';
import { PER_PAGE } from '../src/lib/paging.js';
import { categoryOf } from '../src/lib/category.js';
import { LOCAL_POSTERS } from '../src/data/posters-local.js';
import { STICKY_AD } from '../src/data/ads.js';
import { ratingOf } from '../src/lib/rating.js';
import { RATINGS } from '../src/data/ratings.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'out';

const home = readFileSync(join(OUT, 'index.html'), 'utf8');
const sitemap = readFileSync(join(OUT, 'sitemap.xml'), 'utf8');

const checkHome = {
    cards: (home.match(/card-title/g) || []).length,
    hiddenCards: (home.match(/card-hide/g) || []).length,
    sliderLinks: (home.match(/top-slider/g) || []).length,
    deadLinkTitles: DEAD_IDS.size,
};

const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const movieUrls = urls.filter(u => u.includes('/movie/'));

// Sample pages are picked from the data (not the sitemap): dead links are
// deliberately absent from the sitemap but their pages still exist on disk.
const SITE = 'https://boengnang.vercel.app';
const sampleOf = (pred) => {
    const m = movieDatabase.find(pred);
    return m ? `${SITE}/movie/${slugify(m.id, m.title)}/` : null;
};
const pick = [
    sampleOf((m) => !DEAD_IDS.has(m.id)),                                  // a live movie
    sampleOf((m) => m.type === 'series' && !DEAD_IDS.has(m.id)),           // a live series
    sampleOf((m) => m.id === 'm144'),                                      // a late entry (may be dead)
];

const results = pick.filter(Boolean).map(u => {
    // map URL -> disk path: decode the encodeURIComponent slugs, strip origin
    let path = u.replace(/^https?:\/\/[^/]+/, '');
    let decoded = decodeURIComponent(path);
    const file = join(OUT, decoded, 'index.html');
    let html = null;
    try { html = readFileSync(file, 'utf8'); } catch { return { url: decoded, error: 'FILE NOT FOUND' }; }

    const ld = html.match(/type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    let schema = null;
    try { schema = JSON.parse(ld[1]); } catch {}

    if (!html.includes('class="stream-quality"') || !html.includes('class="list-actions"')) {
        throw new Error(`Missing player controls on ${decoded}`);
    }
    const isSeries = (html.match(/class="ep-btn/g) || []).length > 0;
    return {
        url: decoded,
        ldType: schema && schema['@type'],
        relatedCards: (html.match(/rel-card/g) || []).length,
        epBtns: (html.match(/class="ep-btn/g) || []).length,
        playerCue: html.includes('Artplayer') || html.includes('artplayer'),
        adCue: html.includes('mog.mp4'),
        isSeries,
    };
});

// ── Feature checks (plan items 1-10) ─────────────────────────────────────────
const readPage = (p) => {
    try { return readFileSync(join(OUT, p), 'utf8'); } catch { return ''; }
};
const ldGraph = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => { try { return JSON.parse(m[1]); } catch { return null; } })
    .filter(Boolean);

if ((home.match(/rel="canonical"/g) || []).length !== 1 || !home.includes(`rel="canonical" href="${SITE}/"`)) {
    throw new Error('Expected exactly one homepage canonical for all filter URLs');
}
const stories = movieDatabase.filter(m => m.synopsis);
if (!stories.length) throw new Error('Missing synopses');
const storyOwners = new Map();
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
for (const m of stories) {
    const owner = m.synopsisSource || DUPLICATE_TO_CANONICAL[m.id] || m.id;
    if (!/\p{Script=Lao}/u.test(m.synopsis) || (storyOwners.has(m.synopsis) && storyOwners.get(m.synopsis) !== owner)) {
        throw new Error(`Invalid or repeated synopsis for ${m.id}`);
    }
    storyOwners.set(m.synopsis, owner);
    const html = readPage(`movie/${decodeURIComponent(slugify(m.id, m.title))}/index.html`);
    const text = escapeHtml(m.synopsis);
    if (!html.replaceAll('<!-- -->', '').includes(`</strong> ${text}</p>`)
        || !html.includes(`name="description" content="${text}"`)
        || !ldGraph(html).some(item => ['Movie', 'TVSeries'].includes(item['@type']) && item.description === m.synopsis)
        || (m.synopsisSource && !html.includes('class="synopsis-credit"'))) {
        throw new Error(`Missing synopsis or meta description for ${m.id}`);
    }
}
for (const [slug, { category, heading, picks, guide }] of Object.entries(categoryPages)) {
    const path = `/category/${slug}/`;
    const html = readPage(`category/${slug}/index.html`);
    const expected = catalogEntries.filter((movie) => movie.category === category);
    const hasPicks = picks.every(id => expected.some(m => m.id === id));
    if (html.includes(`<p>${guide}</p>`) !== hasPicks) throw new Error(`Invalid guide for ${slug}`);
    const cards = [...html.matchAll(/<a class="card" href="([^"]+)" data-cat="([^"]+)"/g)];
    if (!home.includes(`href="${path}"`) || !urls.includes(SITE + path)
        || !html.includes(`rel="canonical" href="${SITE}${path}"`)
        || !html.includes('<html lang="lo"') || !html.includes(`<h1>${heading}</h1>`)
        || /<meta name="robots"[^>]*content="[^"]*noindex/i.test(html)
        || cards.length !== expected.length
        || cards.some(([, href, cat], i) => cat !== category || href !== `/movie/${expected[i].slug}/`)) {
        throw new Error(`Invalid static category page: ${path}`);
    }
}
const notFound = readPage('404.html');

// VideoObject only exists on live titles; homepage cards are alive-only, so
// read a few of those card links and look for the VideoObject node.
let videoObjectOnLiveTitle = false;
const cardLinks = [...home.matchAll(/class="card[^"]*"\s+href="([^"]+)"/g)].map((m) => m[1]).slice(0, 20);
for (const href of cardLinks) {
    const p = decodeURIComponent(href.replace(/^\/|\/$/g, ''));
    if (ldGraph(readPage(join(p, 'index.html'))).some((x) => x['@type'] === 'VideoObject')) {
        videoObjectOnLiveTitle = true;
        break;
    }
}

// ── Dead-link hygiene (plan #4 item 1) ───────────────────────────────────────
const idOfUrl = (u) => {
    const m = decodeURIComponent(u).match(/-([ms]\d+)\/$/);
    return m ? m[1] : null;
};
const sitemapDeadCount = movieUrls.filter((u) => DEAD_IDS.has(idOfUrl(u))).length;
const liveList = movieDatabase.filter(m => !DEAD_IDS.has(m.id) && !DUPLICATE_TO_CANONICAL[m.id]);
const expectedLive = liveList.length;
const deadSample = movieDatabase.find((m) => DEAD_IDS.has(m.id));
const deadPage = deadSample ? readPage(join('movie', slugify(deadSample.id, deadSample.title), 'index.html')) : '';
const liveSample = movieDatabase.find((m) => !DEAD_IDS.has(m.id));
const livePage = liveSample ? readPage(join('movie', slugify(liveSample.id, liveSample.title), 'index.html')) : '';

// ── Catalog ordering / static pagination (plan #4 item 2) ────────────────────
if (catalogEntries.some(m => 'url' in m || 'episodes' in m)) {
    throw new Error('Playback data leaked into the homepage catalog');
}
const expectedPages = Math.ceil(expectedLive / PER_PAGE);
const pageDirs = (() => { try { return readdirSync(join(OUT, 'page')).length; } catch { return 0; } })();
if (!home.includes('id="library"') || (home.match(/class="poster-heart"/g) || []).length !== PER_PAGE) {
    throw new Error('Missing library or favorite buttons');
}
const homeCardHrefs = [...home.matchAll(/class="card[^"]*"\s+href="([^"]+)"/g)].map((m) => m[1]);
const newestTitle = liveList.at(-1);
const newestSlug = newestTitle ? `/movie/${slugify(newestTitle.id, newestTitle.title)}/` : null;
const pageTwo = readPage(join('page', '2', 'index.html'));

// ── Related variety (plan #4 item 4) ─────────────────────────────────────────
const relHrefs = (html) => [...new Set([...html.matchAll(/class="rel-card"[^>]*href="([^"]+)"/g)].map((m) => m[1]))];
const oneCat = categoryOf(liveList.at(-1));
const relSets = liveList
    .filter((m) => categoryOf(m) === oneCat)
    .slice(-3)
    .map((m) => relHrefs(readPage(join('movie', slugify(m.id, m.title), 'index.html'))));
// three pages of the same category must not show the same six films
const relatedVariety = relSets.every((s) => s.length >= 6) && new Set(relSets.map((s) => s.slice(0, 6).join('|'))).size === relSets.length;
// dead titles cannot play, but their page still suggests playable ones
const deadPagesStillSuggest = movieDatabase
    .filter((m) => DEAD_IDS.has(m.id))
    .slice(0, 3)
    .every((m) => relHrefs(readPage(join('movie', slugify(m.id, m.title), 'index.html'))).length >= 6);

// ── Build-time OG cards (plan #4 item 5) ─────────────────────────────────────
const ogIds = Object.keys(LOCAL_POSTERS);
const ogMissing = ogIds.filter((id) => !existsSync(join(OUT, 'og', `${id}.jpg`)));
const isJpeg = (p) => {
    try { const b = readFileSync(p); return b[0] === 0xff && b[1] === 0xd8; } catch { return false; }
};
const ogDefaultOk = isJpeg(join(OUT, 'og', 'default.jpg'));
const liveOgOk = !!liveSample && livePage.includes(`/og/${liveSample.id}.jpg`);
const noPosterSample = movieDatabase.find((m) => !LOCAL_POSTERS[m.id]);
const noPosterPage = noPosterSample
    ? readPage(join('movie', slugify(noPosterSample.id, noPosterSample.title), 'index.html'))
    : '';
const fallbackOgOk = !!noPosterSample && noPosterPage.includes('/og/default.jpg');

// ── Mobile sticky ad + frequency cap (plan #4 item 8) ────────────────────────
const stickySlotOnHome = home.includes('class="sticky-ad') && home.includes('sa-close');
const capConfigured = STICKY_AD.maxPerDay > 0 && STICKY_AD.cooldownMinutes > 0 && STICKY_AD.dismissHours > 0;

// ── Ops dashboard + worker uptime probe (plan #4 item 10) ────────────────────
const opsHtml = readPage('ops/index.html');
const workerSource = (() => {
    try { return readFileSync(join('stream-proxy', 'worker.js'), 'utf8'); } catch { return ''; }
})();

const features = {
    // item #1 search: bundle contains the cross-script matcher and ?q= support
    searchQParam: home.includes('search_used') || home.includes('q='),
    // item #4 categories rebalanced (override file applied)
    categoryOverrides: home.includes('category-overrides') || home.includes('data-cat="horror"'),
    // item #5 duplicates excluded from sitemap + homepage
    duplicatePagesExcluded: !movieUrls.some((u) => u.endsWith('-m900/')),
    // item #6 random button + 404 recommendations
    randomButton: home.includes('random-btn'),
    notFoundSuggestions: (notFound.match(/class="rel-card"/g) || []).length,
    // item #3 structured data
    websiteSearchAction: ldGraph(home).some((x) => x['@type'] === 'WebSite'),
    videoObjectOnLiveTitle,
    // item #10
    privacyPage: readPage('privacy/index.html').length > 0,
    contactPage: readPage('contact/index.html').length > 0,
    adsTxt: readPage('ads.txt').length > 0,
    // item #2 local posters
    localPostersOnHome: (home.match(/\/posters\//g) || []).length,
    // plan #4 item 1: dead links out of the sitemap, pages noindexed, robots.txt valid
    deadExcludedFromSitemap: sitemapDeadCount === 0,
    sitemapMatchesLiveTitles: movieUrls.length === expectedLive,
    deadPageNoindex: /name="robots"[^>]*content="noindex/i.test(deadPage),
    livePageIndexable: !/name="robots"[^>]*content="noindex/i.test(livePage),
    robotsTxtSitemapSpacing: readPage('robots.txt').includes('Sitemap: http'),
    // plan #4 item 2: newest-first catalog + real /page/N/ pages
    newestFirstOnHome: !!newestSlug && homeCardHrefs[0] === newestSlug,
    homepagePagerIsLinks: home.includes('href="/page/2/"'),
    staticPageCount: pageDirs === Math.max(0, expectedPages - 1),
    pageTwoHasCards: (pageTwo.match(/class="card/g) || []).length >= PER_PAGE,
    pageTwoRelLinks: /rel="prev" href="\/"/.test(pageTwo) && /rel="next" href="\/page\/3\/"/.test(pageTwo),
    sitemapHasPages: movieUrls.length === expectedLive && urls.filter((u) => u.includes('/page/')).length === Math.max(0, expectedPages - 1),
    // plan #4 item 4: related lists are scored, not the same six per category
    relatedVariety,
    deadPagesStillSuggest,
    relatedHasNoDeadLinks: relSets.flat().every((href) => {
        const mm = movieDatabase.find((x) => `/movie/${slugify(x.id, x.title)}/` === decodeURIComponent(href));
        return !mm || !DEAD_IDS.has(mm.id);
    }),
    // plan #4 item 6: TMDB ratings are looked up through lib/rating.js
    ratingFallbackWorks: ratingOf({ id: 'zzz', rating: 0 }) === 0,
    ratingValueWorks: ratingOf({ id: 'zzz', rating: 7.9 }) === 7.9,
    ratingsFilePresent: RATINGS !== undefined,
    // plan #4 item 5: every poster-backed title has a 1200×630 OG card in out/
    ogCardsGenerated: ogMissing.length === 0,
    ogDefaultGenerated: ogDefaultOk,
    livePageHasPerTitleOg: liveOgOk,
    noPosterPageUsesDefaultOg: fallbackOgOk,
    // plan #4 item 8
    stickyMobileAdSlot: stickySlotOnHome,
    stickyAdFrequencyCap: capConfigured,
    // plan #4 item 10
    opsPageExists: opsHtml.includes('Ops Dashboard') && opsHtml.includes('ops-stat'),
    opsPageNoindex: /name="robots"[^>]*content="noindex/i.test(opsHtml),
    opsPageUptimeWidget: opsHtml.includes('uptime-card'),
    workerPingEndpoint: workerSource.includes("'/ping'"),
};

console.log(JSON.stringify({ checkHome, sitemapUrls: urls.length, movieUrls: movieUrls.length, samples: results, features }, null, 1));
