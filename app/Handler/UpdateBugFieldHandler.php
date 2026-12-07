<?php

namespace Handler;

use DTO\UpdateRequest;
use Factory\ResponseFactory;
use Parser\ValueParser;
use Service\BugNotificationService;
use Writer\BugFieldWriter;
use InvalidArgumentException;

class UpdateBugFieldHandler
{

    private ValueParser $parser;
    private BugFieldWriter $writer;

    public function __construct()
    {
        $this->parser = new ValueParser();
        $this->writer = new BugFieldWriter();
    }

    public function run(): array
    {
        try {
            $req = new UpdateRequest($_POST);

            $req->validate();

            $denied = imatic_live_fields_update_denied_reason($req->bugId);
            if ($denied !== null) {
                return ['success' => false, 'error' => $denied];
            }

            if (!plugin_get()->isEditable($req->field, $req->type, $req->customFieldId)) {
                return ['success' => false, 'error' => 'field is not editable inline'];
            }

            $parsed = $this->parser->parse($req);

            $bugBefore = bug_get($req->bugId, true);

            $result = $this->writer->write($req, $parsed);

            # bug_update.php signals this after every update, inline editing has to
            # do the same or plugins hooked on it (automonitoring, integrations)
            # silently never run for changes made from the issue view.
            event_signal('EVENT_UPDATE_BUG', array($bugBefore, bug_get($req->bugId, true)));

            (new BugNotificationService())->notify(
                $result['before'],
                $result['after']
            );

            return ResponseFactory::success($req, $result);

        } catch (InvalidArgumentException $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}
