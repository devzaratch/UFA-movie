'use client';

import { useState } from 'react';

export default function MoodPicker({ groups }) {
    const [selected, select] = useState(null);
    if (!groups.length) return null;
    return <section className="discovery mood-picker">
        <h2>ມື້ນີ້ເບິ່ງຫຍັງດີ?</h2>
        <div className="mood-choices">{groups.map(group =>
            <button type="button" key={group.label} aria-pressed={selected === group.label}
                onClick={() => select(group.label)}>{group.label}</button>
        )}</div>
        <div aria-live="polite">{groups.filter(g => g.label === selected).map(group =>
            <ul key={group.label}>{group.items.map(({ slug, title, reason, micro }) =>
                <li key={slug}><a className="mood-title" href={`/movie/${slug}/`}>
                    <img src={micro} alt="" width="40" height="60" loading="lazy" />
                    <span>{title}<small>{reason}</small></span>
                </a></li>
            )}</ul>
        )}</div>
    </section>;
}
