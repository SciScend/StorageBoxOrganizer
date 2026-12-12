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
    const fuse = useMemo(() => new Fuse(boxes, { keys: ['name', 'location'], threshold: 0.3 }), [boxes]);

    const q = query.trim();
    return useMemo(() => (q ? fuse.search(q).map(r => r.item) : sorted), [q, fuse, sorted]);
}
