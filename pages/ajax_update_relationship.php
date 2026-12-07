<?php

plugin_require_api('core/functions.php');
require_api('authentication_api.php');
require_api('form_api.php');
auth_ensure_user_authenticated();
# Not purged: the issue page reuses one token for all its inline edits.
form_security_validate(ImaticLiveFieldsPlugin::FORM_TOKEN);

header('Content-Type: application/json');

require_api('bug_api.php');
require_api('relationship_api.php');

require_once __DIR__ . '/../app/bootstrap.php';

use Handler\UpdateRelationshipHandler;

$handler = new UpdateRelationshipHandler();

echo json_encode($handler->run());
