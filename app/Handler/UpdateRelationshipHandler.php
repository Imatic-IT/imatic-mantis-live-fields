<?php

namespace Handler;

/**
 * Changes the type of an existing relationship of an issue (related to ->
 * parent of / child of / ...), as seen from that issue.
 *
 * The rules are those of the core "add relationship" form
 * (IssueRelationshipAddCommand): the user has to be able to update the issue
 * the change is made on and to view the other one. The write itself is
 * relationship_upsert(), so history and e-mails are the core ones.
 */
class UpdateRelationshipHandler
{
    public function run(): array
    {
        global $g_relationships;

        $bugId = (int)($_POST['bug_id'] ?? 0);
        $relatedBugId = (int)($_POST['related_bug_id'] ?? 0);
        $type = (string)($_POST['type'] ?? '');

        if (!$bugId || !$relatedBugId || !ctype_digit($type)) {
            return $this->error('missing parameters');
        }

        $type = (int)$type;
        if (!isset($g_relationships[$type])) {
            return $this->error('invalid relationship type');
        }

        $denied = imatic_live_fields_update_denied_reason($bugId);
        if ($denied !== null) {
            return $this->error($denied);
        }

        # Only an existing relationship is edited here; a new one is added
        # through the core form.
        if (!relationship_exists($bugId, $relatedBugId) || !bug_exists($relatedBugId)) {
            return $this->error(error_string(ERROR_RELATIONSHIP_NOT_FOUND));
        }

        $viewThreshold = config_get('view_bug_threshold', null, null, bug_get_field($relatedBugId, 'project_id'));
        if (!access_has_bug_level($viewThreshold, $relatedBugId)) {
            error_parameters($relatedBugId);
            return $this->error(error_string(ERROR_RELATIONSHIP_ACCESS_LEVEL_TO_DEST_BUG_TOO_LOW));
        }

        $projectId = (int)bug_get_field($bugId, 'project_id');
        if ($projectId != helper_get_current_project()) {
            # Same as the core command: notifications are built in the context
            # of the issue's project.
            global $g_project_override;
            $g_project_override = $projectId;
        }

        relationship_upsert($bugId, $relatedBugId, $type);

        return [
            'success' => true,
            'type' => (string)$type,
            'label' => lang_get($g_relationships[$type]['#description']),
            # Drives the "not all the children are resolved" row under the table.
            'can_resolve' => relationship_can_resolve_bug($bugId),
            'warning' => lang_get('relationship_warning_blocking_bugs_not_resolved'),
        ];
    }

    private function error(string $message): array
    {
        return ['success' => false, 'error' => $message];
    }
}
