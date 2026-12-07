<?php

/**
 * Why the current user may not edit the issue inline, or null when they may.
 *
 * Same conditions the issue view uses to offer editing at all
 * (ImaticLiveFieldsPlugin::eventLayoutPageFooter()); the endpoints have to
 * repeat them, a request can be sent without the page.
 */
function imatic_live_fields_update_denied_reason(int $bugId): ?string {
    if (!bug_exists($bugId)) {
        error_parameters($bugId);
        return error_string(ERROR_BUG_NOT_FOUND);
    }

    if (bug_is_readonly($bugId)) {
        error_parameters($bugId);
        return error_string(ERROR_BUG_READ_ONLY_ACTION_DENIED);
    }

    $threshold = config_get('update_bug_threshold', null, null, bug_get_field($bugId, 'project_id'));
    if (!access_has_bug_level($threshold, $bugId)) {
        return error_string(ERROR_ACCESS_DENIED);
    }

    return null;
}

function update_long_text_field(int $bugId, string $field, string $value): bool {
    $allowedFields = ['description', 'steps_to_reproduce', 'additional_information'];
    if (!in_array($field, $allowedFields, true)) {
        throw new \InvalidArgumentException('Unsupported long text field: ' . $field);
    }

    $t_query = 'SELECT bug_text_id FROM {bug} WHERE id=' . db_param();
    $t_result = db_query($t_query, [$bugId]);
    $t_row = db_fetch_array($t_result);
    $bugTextId = $t_row['bug_text_id'] ?? null;

    if (!$bugTextId) {
        throw new \RuntimeException('Bug text ID not found for bug ' . $bugId);
    }

    $t_query = 'UPDATE {bug_text} SET ' . $field . '=' . db_param() . ' WHERE id=' . db_param();
    db_query($t_query, [$value, $bugTextId]);

    history_log_event_direct($bugId, $field, '', $value);

    bug_clear_cache($bugId);
    # The texts have a cache of their own. Left alone, bug_get() keeps returning
    # the old text and EVENT_UPDATE_BUG listeners see an update that changed nothing.
    bug_text_clear_cache($bugId);

    return true;
}
