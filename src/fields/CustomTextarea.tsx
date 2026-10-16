import { Field } from "../types/types";
import { Actions } from "../components/Actions";
import { Editor, Viewer } from "@toast-ui/react-editor";
import "@toast-ui/editor/dist/toastui-editor.css";
import { InlineHint } from "../components/InlineHint";
import { sendAjaxUpdate } from "../utils/ajaxUpdateField";
import { isSaveShortcut, saveShortcutLabel } from "../utils/shortcuts";
import { t } from "../utils/lang";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { MentionsToolbar } from "../components/MentionsToolbar";
import { getUsersForMention, autoLinkMarkdown } from "../utils/utils";
import DOMPurify from "dompurify";

// toast-ui's built-in sanitizer drops links with non-standard protocols
// (e.g. thunderlink://), which bugnotes — rendered by ImaticFormatting — keep.
// Extend DOMPurify's default protocol allowlist with thunderlink so those
// links survive in the description Viewer too.
const ALLOWED_URI_REGEXP =
    /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp|thunderlink):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i;

const sanitizeWithThunderlink = (html: string): string =>
    DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP }) as string;

interface CustomTextareaProps {
    field: Field;
    tdElement: HTMLElement;
}

const isHtmlEmail = (text: string): boolean => {
    return /<html[\s>]/i.test(text) || /<body[\s>]/i.test(text) || /<head[\s>]/i.test(text);
};

// Keep live-edit active everywhere except on links: a ctrl/cmd+click on an
// anchor must open the link (the browser's default), not switch to edit mode.
const isLinkClick = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest("a") !== null;

export const CustomTextarea: React.FC<CustomTextareaProps> = ({ field, tdElement }) => {
    const [storedValue, setStoredValue] = useState(field.value || "\u00A0");
    const [displayValue, setDisplayValue] = useState(autoLinkMarkdown(storedValue));

    const htmlEmailParts = useMemo(() => {
        if (!isHtmlEmail(storedValue)) return null;
        const match = storedValue.match(/([\s\S]*?)(<html[\s\S]*)/i);
        return {
            prefix: match ? match[1].trim() : '',
            html: match ? match[2] : storedValue,
        };
    }, [storedValue]);
    const [editingValue, setEditingValue] = useState(storedValue);
    const [visible, setVisible] = useState(false);
    const [mentionUsers, setMentionUsers] = useState<{ key: string; value: string }[]>([]);

    const editorRef = useRef<Editor>(null);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);

    const handleSave = async () => {
        if (savingRef.current) return;
        savingRef.current = true;
        setSaving(true);

        try {
            const newValue = editorRef.current?.getInstance().getMarkdown() ?? "";

            const response = await sendAjaxUpdate((formData) => {
                formData.append("value", newValue);
                formData.append("field", field.field);
                formData.append("type", field.type);
                if (field.field_id) {
                    formData.append("custom_field_id", field.field_id.toString());
                }
            });

            if (response.success) {
                setStoredValue(newValue);
                setDisplayValue(autoLinkMarkdown(newValue));
                setEditingValue(newValue);
                setVisible(false);
            } else {
                alert(t("save_failed", { message: response.message ?? "" }));
            }
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setEditingValue(storedValue);
        setVisible(false);
    };

    // Capture phase on the editor's wrapper, so the shortcut is taken before
    // the editor's ProseMirror keymap can turn the Enter into a new line.
    const handleKeyDownCapture = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (!isSaveShortcut(e)) return;
        e.preventDefault();
        e.stopPropagation();
        handleSave();
    };

    useEffect(() => {
        if (!visible) return;
        setMentionUsers(getUsersForMention());
    }, [visible]);

    useEffect(() => {
        (window as any).imaticFormsRender?.();
    }, []);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (isLinkClick(e.target)) return;
            if (e.ctrlKey || e.metaKey) setVisible(true);
        };
        tdElement.addEventListener("click", handler);
        return () => tdElement.removeEventListener("click", handler);
    }, [tdElement]);

    return (
        <>
            {!visible ? (
                <InlineHint>
                    <div
                        style={{
                            cursor: "pointer",
                            width: "100%",
                            minHeight: "1.4em",
                            display: "block",
                        }}
                        onClick={(e) => {
                            if (isLinkClick(e.target)) return;
                            if (e.ctrlKey || e.metaKey) setVisible(true);
                        }}
                    >
                        {htmlEmailParts ? (
                            <>
                                {htmlEmailParts.prefix && <Viewer initialValue={htmlEmailParts.prefix} customHTMLSanitizer={sanitizeWithThunderlink} />}
                                <iframe
                                    srcDoc={htmlEmailParts.html}
                                    style={{ width: "100%", minHeight: "500px", border: "1px solid #ccc", borderRadius: "4px", display: "block" }}
                                    sandbox="allow-same-origin"
                                    loading="lazy"
                                />
                            </>
                        ) : (
                            <Viewer initialValue={displayValue} customHTMLSanitizer={sanitizeWithThunderlink} />
                        )}
                    </div>
                </InlineHint>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div onKeyDownCapture={handleKeyDownCapture}>
                        <Editor
                            ref={editorRef}
                            initialValue={editingValue}
                            initialEditType="markdown"
                            previewStyle="tab"
                            height="350px"
                            usageStatistics={false}
                        />
                    </div>

                    <MentionsToolbar
                        users={mentionUsers}
                        onInsert={(userKey) => {
                            const editor = editorRef.current?.getInstance();
                            if (!editor) return;

                            editor.replaceSelection(`@${userKey} `);
                            editor.focus();
                        }}
                    />

                    <Actions
                        onSave={handleSave}
                        onCancel={handleCancel}
                        saveShortcut={saveShortcutLabel()}
                        disabled={saving}
                    />
                </div>
            )}
        </>
    );
};