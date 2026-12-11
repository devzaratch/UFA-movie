import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import BottomNav from '../components/BottomNav.jsx';
import HomeGrid from '../components/HomeGrid.jsx';
import MoodPicker from '../components/MoodPicker.jsx';
import { moodGroups } from '../lib/mood-picks.js';
import AdBanner from '../components/AdBanner.jsx';
import { catalogEntries } from '../lib/catalog.js';
import { SITE } from './sitemap.js';

export const metadata = {
    alternates: { canonical: '/' },
    verification: { google: '2aw9YTOL8m6f6hakm8qqdfSDG3NtpX_1ve0CvkCljn4' },
};

export default function HomePage() {
    // All entries are rendered server-side (build time): slider, sidebar and every card.
    // HomeGrid is a client component that only toggles visibility for
    // search / category / year filtering + pagination.
    // Order + filtering live in lib/catalog.js: newest first, dead links and
    // duplicate titles left out (their /movie/<slug>/ pages still exist).
    const entries = catalogEntries;

    return (
        <>
            {/* WebSite + SearchAction: tells Google our catalog search lives at
                /?q=…, which is a real, shareable URL (HomeGrid reads it). */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'WebSite',
                        name: 'BOENGNANG',
                        alternateName: 'ເບິ່ງໜັງອອນໄລນ໌ BOENGNANG',
                        url: `${SITE}/`,
                        inLanguage: ['lo', 'th'],
                        potentialAction: {
                            '@type': 'SearchAction',
                            target: {
                                '@type': 'EntryPoint',
                                urlTemplate: `${SITE}/?q={search_term_string}`,
                            },
                            'query-input': 'required name=search_term_string',
                        },
                    }),
                }}
            />
            <Header total={entries.length} />

            <div className="wrap">
                <div className="slider-box">
                    <ul className="top-slider">
                        {entries.slice(0, 28).map((m) => (
                            <li key={m.id}>
                                <a href={`/movie/${m.slug}/`}>
                                    <img src={m.poster} alt={`${m.title} BOENGNANG`} width={198} height={297} loading="eager" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <AdBanner />

                <div className="layout">
                    <div className="content">
                        <div className="seo-box">
                            <h1>ເບິ່ງໜັງອອນໄລນ໌ກັບ BOENGNANG</h1>
                            <p>ເລືອກໜັງຈາກໂປສເຕີ ຫຼື ພິມຊື່ເລື່ອງໃນຊ່ອງຄົ້ນຫາ. ຖ້າຢາກເບິ່ງໜັງ HD ໃຫ້ຊອກຫາປ້າຍ HD ຢູ່ເທິງໂປສເຕີ.</p>
                            <p>ມັກເລື່ອງລຶກລັບຊວນຂົນລຸກ? ເລືອກ <a href="/category/horror/">ເບິ່ງໜັງຜີອອນໄລນ໌</a> ຫຼື ເຂົ້າໄປ <a href="/category/series/">ເບິ່ງຊີຣີອອນໄລນ໌</a> ເພື່ອເລືອກເບິ່ງເປັນຕອນ.</p>
                            <p>ຖ້າຈື່ປີທີ່ໜັງອອກສາຍໄດ້ ໃຫ້ເລືອກປີໃນຕົວກອງດ້ານລຸ່ມ. ທ່ານສາມາດເລືອກໝວດໜັງໃນປີນັ້ນໄດ້ອີກດ້ວຍ.</p>
                        </div>

                        <MoodPicker groups={moodGroups(entries)} />
                        <HomeGrid entries={entries} />
                    </div>

                    <aside className="sidebar">
                        <div className="side-box">
                            <div className="side-title">ເລື່ອງລ້າສຸດ (ล่าสุด)</div>
                            <ul className="side-list">
                                {entries.slice(0, 12).map((m) => (
                                    <li key={m.id}>
                                        <a href={`/movie/${m.slug}/`}>
                                            <img src={m.micro} alt={m.title} width={36} height={54} loading="lazy" /> <span>{m.title}</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="side-box">
                            <div className="side-title">ໝວດໝູ່ (หมวดหมู่)</div>
                            <ul className="side-list">
                                <li><a href="/">ທັງໝົດ (ทั้งหมด)</a></li>
                                <li><a href="/category/action/">ແອັກຊັນ (Action)</a></li>
                                <li><a href="/category/horror/">ໜັງຜີ (Horror)</a></li>
                                <li><a href="/category/anime/">ອະນິເມະ (Anime)</a></li>
                                <li><a href="/category/series/">ຊີລີ້ (Series)</a></li>
                                <li><a href="/category/drama/">ດຣາມ່າ (Drama)</a></li>
                            </ul>
                        </div>
                        <a className="side-promo" href="https://ufasbosclub.com/register" target="_blank" rel="noreferrer">
                            ສະໝັກສະມາຊິກ (สมัครสมาชิก)
                            <span>ຮັບໜັງຄົມຊັດ HD ພາກໄທ ເຕັມເລື່ອງ ທຸກຮູບແບບ</span>
                        </a>
                    </aside>
                </div>
            </div>

            <Footer />
            <BottomNav />
        </>
    );
}
