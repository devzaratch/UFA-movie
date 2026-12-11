import Header from '../../components/Header.jsx';
import Footer from '../../components/Footer.jsx';
import BottomNav from '../../components/BottomNav.jsx';
import { movieDatabase } from '../../data/movies.js';
import { DEAD_IDS } from '../../data/dead-links.js';
import recorded from '../../data/catalog-updates.json';
import { catalogEntries } from '../../lib/catalog.js';
import { catalogSnapshot, siteDate, updateHistory } from '../../lib/catalog-updates.js';

export const metadata = { title: 'ອັບເດດລ່າສຸດ | BOENGNANG', alternates: { canonical: '/updates/' } };
const labels = { added: 'ເລື່ອງທີ່ເພີ່ມເຂົ້າໃໝ່', episodes: 'ຊີຣີທີ່ມີຕອນໃໝ່', restored: 'ກັບມາເບິ່ງໄດ້ແລ້ວ' };

export default function UpdatesPage() {
    const history = updateHistory(recorded.snapshot, catalogSnapshot(movieDatabase, DEAD_IDS), recorded.history, siteDate());
    const live = new Map(catalogEntries.map(m => [m.id, m]));
    return <><Header /><main className="wrap discovery">
        <h1>ອັບເດດລ່າສຸດ</h1>
        {Object.entries(labels).map(([key, label]) => {
            const items = history[key].filter(event => live.has(event.id)).slice(0, 12);
            return <section key={key}><h2>{label}</h2>
                {items.length ? <ul>{items.map(({ id, date, count }) => {
                    const movie = live.get(id);
                    return <li key={id}><a href={`/movie/${movie.slug}/`}>{movie.title}</a>
                        <small><time dateTime={date}>{date}</time>{key === 'episodes' && ` · ເພີ່ມ ${count} ຕອນ`}</small></li>;
                })}</ul> : <p>ຍັງບໍ່ມີລາຍການອັບເດດ</p>}
            </section>;
        })}
    </main><Footer /><BottomNav /></>;
}
