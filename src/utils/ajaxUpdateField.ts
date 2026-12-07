import { getConfig, getBugIdFromUrl } from "./utils";
import { Field } from '../types/types'

export interface AjaxUpdateResponse {
    success: boolean;
    message?: string;
    /** the handler reports failures as `error` (ResponseFactory::error) */
    error?: string;
    value?: string;
    overdue_level?: string | number;
    /** relationship endpoint: translated name of the saved type */
    label?: string;
    /** relationship endpoint: false while a child issue is still unresolved */
    can_resolve?: boolean;
    /** relationship endpoint: the core warning shown when can_resolve is false */
    warning?: string;
}

/**
 * Adds the CSRF token of the page to a request. Both endpoints validate it
 * (ImaticLiveFieldsPlugin::FORM_TOKEN) and refuse a request without it.
 */
export function appendSecurityToken(data: FormData): void {
    const token = getConfig()?.securityToken;

    if (token?.name) {
        data.append(token.name, token.value ?? '');
    }
}

export async function sendAjaxUpdate(
    setDataFn: (data: FormData) => void,
    /** endpoint to post to; the field update page unless given */
    url?: string
): Promise<AjaxUpdateResponse> {
    const config = getConfig();
    const ajaxUpdatePage = url ?? config?.ajaxUpdatePage;

    if (!ajaxUpdatePage) {
        console.error('AJAX update page URL not found in config');
        return { success: false, message: 'AJAX update page URL not configured' };
    }

    const data = new FormData();
    setDataFn(data);

    appendSecurityToken(data);

    const bugId: number | null = getBugIdFromUrl();

    if (bugId) {
        data.append('bug_id', bugId.toString());
    }

    try {
        const response = await fetch(ajaxUpdatePage, {
            method: 'POST',
            body: data,
            credentials: 'same-origin',
        });

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        const json = await response.json() as AjaxUpdateResponse;

        if (!json.success) {
            json.message = json.message ?? json.error;
            console.error('Update failed:', json.message);
        }

        return json;

    } catch (error) {
        console.error('AJAX update error:', error);
        return { success: false, message: String(error) };
    }
}

export async function ajaxUpdateField(
    field: Field,
    value?: string | null,
    bugnote?: string | null
): Promise<AjaxUpdateResponse> {
    const config = getConfig();

    if (!config || !config.ajaxUpdatePage) {
        console.error('AJAX update page URL not found in config');
        return { success: false, message: 'AJAX update page URL not configured' };
    }

    const ajaxUpdatePage = config.ajaxUpdatePage;

    const data = new FormData();
    data.append('field', field.field);
    data.append('type', field.type);
    data.append('value', value ?? '');
    data.append('bugnote', bugnote ?? '');

    if (field.field_id) data.append('custom_field_id', field.field_id.toString());

    appendSecurityToken(data);

    const bugId: number | null = getBugIdFromUrl();

    if (bugId) {
        data.append('bug_id', bugId.toString());
    }

    try {
        const response = await fetch(ajaxUpdatePage, {
            method: 'POST',
            body: data,
            credentials: 'same-origin',
        });

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        const json = await response.json() as AjaxUpdateResponse;

        if (!json.success) {
            json.message = json.message ?? json.error;
            console.error('Update failed:', json.message);
        }

        return json;
    } catch (error) {
        console.error('AJAX update error:', error);
        return { success: false, message: String(error) };
    }
}
