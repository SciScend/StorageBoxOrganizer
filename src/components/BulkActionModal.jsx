import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';
import { Package, Check, Search, X } from 'lucide-react';
import { TagInput } from './TagInput';
import { parseTagInput } from '../utils/tagUtils';
import { useBoxSearch } from '../hooks/useBoxSearch';
import { useTranslation } from '../translations';

/**
 * What to do with the items currently selected: put them somewhere, or tag them.
 *
 * One component for both because they are the same shape — a count, one choice,
 * one confirm — and because the two used to be the same twenty taps.
 *
 * `mode` is 'move' | 'tag' | null (closed).
 */
export function BulkActionModal({ mode, count, boxes = [], availableTags = [], onClose, onMove, onTag }) {
    const { t } = useTranslation();
    // No reset effect: App gives this a `key` of the current mode, so opening
    // it is a fresh mount and these defaults are the reset.
    const [boxId, setBoxId] = useState('');
    const [tags, setTags] = useState('');
    const [query, setQuery] = useState('');
    const searchRef = useRef(null);
    // Same search and A-Я order as the item modals' box field (BoxPicker).
    const results = useBoxSearch(boxes, query);

    // Focus the search only where there is a physical keyboard: on a phone it
    // would raise the keyboard over the list for someone who only wants to
    // tap a box (as in the tag filter).
    useEffect(() => {
        if (mode === 'move' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
            searchRef.current?.focus();
        }
    }, [mode]);

    const submit = (e) => {
        e.preventDefault();
        if (mode === 'move') {
            onMove(boxId);
        } else {
            const parsed = parseTagInput(tags);
            if (parsed.length === 0) return;
            onTag(parsed);
        }
        onClose();
    };

    return (
        <Modal
            isOpen={!!mode}
            onClose={onClose}
            title={mode === 'tag' ? t('select.tagTitle') : t('select.moveTitle')}
        >
            <form onSubmit={submit} className="space-y-4">
                <p className="text-sm text-muted">
                    {mode === 'tag'
                        ? t('select.tagIntro', { count })
                        : t('select.moveIntro', { count })}
                </p>

                {mode === 'move' ? (
                    <>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                            <input
                                ref={searchRef}
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    // Enter picks the best match. It must not submit:
                                    // that would move everything to whatever was
                                    // chosen before the search, "no box" by default.
                                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        if (query.trim() && results.length > 0) setBoxId(results[0].id);
                                    }
                                }}
                                className="input pl-10 pr-10 text-[16px]"
                                placeholder={t('box.search')}
                                aria-label={t('box.search')}
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-content"
                                    aria-label={t('search.clear')}
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>

                        <div className="max-h-72 overflow-y-auto -mx-1 px-1 space-y-1" role="listbox">
                            {/* "No box" is a real destination, not an absence: taking
                                things back out of a box is as ordinary as putting
                                them in, and it is how the unfiled list gets used. */}
                            {!query.trim() && (
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={boxId === ''}
                                    onClick={() => setBoxId('')}
                                    className={`picker-row ${boxId === '' ? 'picker-row--on' : ''}`}
                                >
                                    <span className="picker-row__thumb flex items-center justify-center text-muted">
                                        <Package size={18} />
                                    </span>
                                    <span className="flex-1 min-w-0 text-sm font-medium text-content truncate text-left">
                                        {t('box.unassignedOption')}
                                    </span>
                                    {boxId === '' && <Check size={18} className="shrink-0 text-primary" />}
                                </button>
                            )}

                            {results.map(box => (
                                <button
                                    key={box.id}
                                    type="button"
                                    role="option"
                                    aria-selected={boxId === box.id}
                                    onClick={() => setBoxId(box.id)}
                                    className={`picker-row ${boxId === box.id ? 'picker-row--on' : ''}`}
                                >
                                    {box.image ? (
                                        <img src={box.image} alt="" className="picker-row__thumb" />
                                    ) : (
                                        <span className="picker-row__thumb flex items-center justify-center text-muted">
                                            <Package size={18} />
                                        </span>
                                    )}
                                    <span className="flex-1 min-w-0 text-left text-sm font-medium text-content line-clamp-2 break-words">
                                        {box.name}
                                        {box.location && (
                                            <span className="font-normal text-muted"> / {box.location}</span>
                                        )}
                                    </span>
                                    {boxId === box.id && <Check size={18} className="shrink-0 text-primary" />}
                                </button>
                            ))}

                            {query.trim() && results.length === 0 && (
                                <p className="text-sm text-muted py-6 text-center">
                                    {t('search.noMatchFor', { query: query.trim() })}
                                </p>
                            )}
                        </div>
                    </>
                ) : (
                    <TagInput
                        value={tags}
                        onChange={setTags}
                        suggestions={availableTags}
                        placeholder={t('item.tagsPlaceholder')}
                        hint={{ remove: (tag) => t('tags.remove', { tag }) }}
                    />
                )}

                <div className="pt-4 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="btn btn-ghost">{t('common.cancel')}</button>
                    <button type="submit" className="btn btn-primary">
                        {mode === 'tag' ? t('select.tagApply') : t('select.moveApply')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
