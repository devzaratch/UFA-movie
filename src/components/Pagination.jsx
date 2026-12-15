import { pageHref, pageItems } from '../lib/paging.js';

export default function Pagination({ current, total, onPage }) {
    if (total <= 1) return null;

    // Filtered results page locally. The full catalog uses crawlable links.
    function control(page, text, label) {
        const disabled = page < 1 || page > total;
        const props = {
            'aria-label': label,
            'aria-current': page === current ? 'page' : undefined,
            className: page === current ? 'cur' : '',
        };
        if (onPage) {
            return <button key={page} {...props} disabled={disabled} onClick={() => onPage(page)}>{text}</button>;
        }
        if (disabled) return <a className="off" aria-label={label} aria-disabled="true">{text}</a>;
        return <a key={page} {...props} href={pageHref(page)}>{text}</a>;
    }

    return (
        <nav id="pagination" aria-label="ໜ້າລວມໜັງ (หน้ารวมหนัง)">
            {control(current - 1, '‹', 'ໜ້າກ່ອນ (หน้าก่อน)')}
            {pageItems(current, total).map((item, index) =>
                item === '…' ? <span key={`dots-${index}`} className="dots">…</span> : control(item, item)
            )}
            {control(current + 1, '›', 'ໜ້າຕໍ່ໄປ (หน้าต่อไป)')}
            <span className="page-note">ໜ້າ {current}/{total}</span>
        </nav>
    );
}
