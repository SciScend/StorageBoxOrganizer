import { useMemo } from 'react';
import Fuse from 'fuse.js';
import { useTranslation } from '../translations';

/** "Коледна украса / мазе": two boxes may share a name, so the place goes with it. */
export const boxLabel = (box) => (box.location ? `${box.name} / ${box.location}` : box.name);

/**
 * The boxes a picker offers for `query`. With nothing typed, A-Я by label
 * (`Intl.Collator` in the UI language, since a plain sort puts every Latin
 * name before every Cyrillic one); once something is typed, Fuse's relevance
 * order on name and location, so the first row is the best match.
 *
 * Shared by BoxPicker and the bulk "move to" list, so the same keystrokes
 * find the same box in both.
 */
export function useBoxSearch(boxes, query) {
    const { lang } = useTranslation();
    const collator = useMemo(() => new Intl.Collator(lang, { sensitivity: 'base', numeric: true }), [lang]);
    const sorted = useMemo(
        () => [...boxes].sort((a, b) => collator.compare(boxLabel(a), boxLabel(b))),
        [boxes, collator]
    );
    const fuse = useMemo(
        () => new Fuse(boxes, { keys: ['name', 'location'], threshold: 0.3, useExtendedSearch: true }),
        [boxes]
    );

    const q = query.trim();
    return useMemo(() => {
        // Fuse's extended search reads a leading ' = ! ^ or a trailing $ as an
        // operator; strip them so what a user types is always a plain, fuzzy word.
        const words = q.split(/\s+/).map(w => w.replace(/^['=!^]+|\$+$/g, '')).filter(Boolean);
        if (words.length === 0) return sorted;
        if (words.length === 1) return fuse.search(words[0]).map(r => r.item);
        // Several words ("коледна мазе"): every word has to match, each in the
        // name or the location, so a box can be found by what it is and where
        // it is at once. Matched as one string, the query has to fit a single
        // field and finds nothing.
        return fuse
            .search({ $and: words.map(w => ({ $or: [{ name: w }, { location: w }] })) })
            .map(r => r.item);
    }, [q, fuse, sorted]);
}
