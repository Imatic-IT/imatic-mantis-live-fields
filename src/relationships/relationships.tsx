import {createRoot} from 'react-dom/client';
import {CustomSelect} from '../fields/CustomSelect';
import {SelectOption} from '../types/types';
import {sendAjaxUpdate} from '../utils/ajaxUpdateField';
import {t} from '../utils/lang';

/**
 * Inline editing of the relationship type in the core "Relationships" box:
 * Ctrl/Cmd + click on the type ("related to", "parent of", ...) offers the
 * other types, the same way the enum fields of the issue are edited.
 *
 * The core table carries no ids, so a row is matched to its relationship by
 * the issue link in the second cell. Two issues have at most one relationship,
 * which makes the pair enough for the server as well.
 */

interface RelationshipItem {
    /** the issue on the other end of the relationship */
    bugId: number;
    /** relationship type as seen from the viewed issue */
    type: string;
}

export interface RelationshipsConfig {
    items: RelationshipItem[];
    types: SelectOption[];
    updatePage: string;
}

const WARNING_ROW_CLASS = 'imatic-live-relationship-warning';

export function mountRelationships(config?: RelationshipsConfig): void {
    try {
        mount(config);
    } catch (e) {
        // The box works without inline editing; never break the issue page.
        console.error('Relationship inline edit failed to start:', e);
    }
}

function mount(config?: RelationshipsConfig): void {
    if (!config?.items?.length || !config.updatePage) return;

    const table = findTable();
    if (!table) return;

    Array.from(table.rows).forEach(row => {
        const bugId = relatedBugId(row);
        const item = config.items.find(i => i.bugId === bugId);
        const cell = row.cells[0];
        if (!item || !cell) return;

        // The core prints the type with non-breaking spaces; keep it on one line.
        cell.style.whiteSpace = 'nowrap';

        const save = async (value: string) => {
            const response = await sendAjaxUpdate(data => {
                data.append('related_bug_id', String(item.bugId));
                data.append('type', value);
            }, config.updatePage);

            if (response.success) {
                syncWarning(table, response.can_resolve === false, response.warning ?? '');
            } else {
                alert(t('save_failed', {message: response.message ?? ''}));
            }

            return response;
        };

        createRoot(cell).render(
            <CustomSelect
                field={{field: 'relationship', type: 'select', value: item.type, options: config.types}}
                tdElement={cell}
                save={save}
            />
        );
    });
}

/** The table of the box that lists the relationships (rows carry `.issue-status`). */
function findTable(): HTMLTableElement | null {
    const box = document.getElementById('relationships');
    if (!box) return null;

    return Array.from(box.querySelectorAll<HTMLTableElement>('table'))
        .find(table => table.querySelector('.issue-status')) ?? null;
}

/** Id of the issue a row links to, or null for a row that is not a relationship. */
function relatedBugId(row: HTMLTableRowElement): number | null {
    const link = row.cells[1]?.querySelector<HTMLAnchorElement>('a[href]');
    if (!link) return null;

    const fromHref = /[?&]id=(\d+)/.exec(link.getAttribute('href') ?? '');
    const id = parseInt(fromHref ? fromHref[1] : (link.textContent ?? ''), 10);

    return Number.isNaN(id) ? null : id;
}

/**
 * The core ends the table with a warning row while a child issue is not
 * resolved. A type change can make it appear or go away, so the row follows
 * the answer of the server instead of waiting for a reload.
 */
function syncWarning(table: HTMLTableElement, show: boolean, text: string): void {
    const existing = Array.from(table.rows)
        .find(row => row.classList.contains(WARNING_ROW_CLASS) || isCoreWarningRow(row));

    if (!show) {
        existing?.remove();
        return;
    }
    if (existing || !text) return;

    const row = (table.tBodies[0] ?? table).appendChild(document.createElement('tr'));
    row.className = WARNING_ROW_CLASS;

    const cell = row.insertCell();
    cell.colSpan = table.rows[0]?.cells.length ?? 5;
    cell.appendChild(document.createElement('strong')).textContent = text;
}

function isCoreWarningRow(row: HTMLTableRowElement): boolean {
    return row.cells.length === 1 && row.cells[0].colSpan > 1;
}
