import Header from '../components/Header.jsx';
import Sidebar from '../components/Sidebar.jsx';
import Footer from '../components/Footer.jsx';
import HomeGrid from '../components/HomeGrid.jsx';
import MoodPicker from '../components/MoodPicker.jsx';
import { moodGroups } from '../lib/mood-picks.js';
import AdBanner from '../components/AdBanner.jsx';
import { catalogEntries as entries } from '../lib/catalog.js';
import { SITE } from './sitemap.js';

export const metadata = {
    alternates: { canonical: `${SITE}/` },
    verification: { google: '2aw9YTOL8m6f6hakm8qqdfSDG3NtpX_1ve0CvkCljn4' },
};

export default function HomePage() {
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
                            <p>ຖ້າມັກສາກໄລ່ລ່າ ລອງເບິ່ງ <a href="/category/action/">ໜັງແອັກຊັນ</a>. ມື້ທີ່ຢາກປ່ຽນບັນຍາກາດ ມີທັງ <a href="/category/anime/">ກາຕູນ ແລະ ອະນິເມະ</a> ກັບ <a href="/category/drama/">ໜັງດຣາມ່າ</a> ໃຫ້ເລືອກ.</p>
                            <p>ຖ້າຈື່ປີທີ່ໜັງອອກສາຍໄດ້ ໃຫ້ເລືອກປີໃນຕົວກອງດ້ານລຸ່ມ. ທ່ານສາມາດເລືອກໝວດໜັງໃນປີນັ້ນໄດ້ອີກດ້ວຍ.</p>
                        </div>

                        <MoodPicker groups={moodGroups(entries)} />
                        <HomeGrid entries={entries} />
                    </div>

                    <Sidebar
                        movies={entries.slice(0, 12)}
                        title="ເລື່ອງລ້າສຸດ (ล่าสุด)"
                        promoUrl="https://ufasbosclub.com/register"
                    />
                </div>
            </div>

            <Footer />
        </>
    );
}
