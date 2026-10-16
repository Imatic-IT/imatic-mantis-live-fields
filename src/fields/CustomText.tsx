import React, {useState, useRef, useEffect} from "react";
import {Field} from "../types/types";
import {InlineHint} from "../components/InlineHint";
import {Actions} from "../components/Actions";
import {sendAjaxUpdate} from "../utils/ajaxUpdateField";
import {isSaveShortcut, saveShortcutLabel} from "../utils/shortcuts";
import {t} from "../utils/lang";

interface CustomTextProps {
    field: Field;
    tdElement?: HTMLElement;
}

function stripIssuePrefix(summary: string): string {
    const match = summary.match(/^(\d+:)\s*/);
    return match ? summary.replace(match[0], '') : summary;
}

function getIssuePrefix(summary: string): string {
    const match = summary.match(/^(\d+:)\s*/);
    return match ? match[1] : '';
}

function addIssuePrefix(summary: string, prefix: string): string {
    return `${prefix} ${summary}`;
}

export const CustomText: React.FC<CustomTextProps> = ({field, tdElement}) => {
    const initialValue = tdElement?.textContent?.trim() || "";
    const [visible, setVisible] = useState(false);
    const [currentValue, setCurrentValue] = useState(initialValue);
    const [editingValue, setEditingValue] = useState(
        field.field === "summary" ? stripIssuePrefix(initialValue) : initialValue
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);

    useEffect(() => {
        if (visible) inputRef.current?.focus();
    }, [visible]);

    const handleSave = async () => {
        if (savingRef.current) return;
        savingRef.current = true;
        setSaving(true);

        try {
            const valueToSave = editingValue;
            const response = await sendAjaxUpdate((formData) => {
                formData.append("field", field.field);
                formData.append("type", field.type);
                formData.append("value", valueToSave);
            });

            if (response.success) {
                let finalValue = valueToSave;

                if (field.field === "summary") {
                    const prefix = getIssuePrefix(currentValue);
                    finalValue = addIssuePrefix(valueToSave, prefix);
                }

                setCurrentValue(finalValue);
            } else {
                alert(t("save_failed", {message: response.message ?? ""}));
            }

            setVisible(false);
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    const handleCancel = () => {
        let cancelValue = editingValue;
        if (field.field === "summary") {
            const prefix = getIssuePrefix(currentValue);
            cancelValue = addIssuePrefix(stripIssuePrefix(currentValue), prefix);
        }

        setEditingValue(stripIssuePrefix(cancelValue));
        setVisible(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!isSaveShortcut(e)) return;
        e.preventDefault();
        handleSave();
    };

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.ctrlKey || e.metaKey) {
            setEditingValue(
                field.field === "summary" ? stripIssuePrefix(currentValue) : currentValue
            );
            setVisible(true);
        }
    };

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
                        onClick={handleClick}>
                        {currentValue || "\u00A0"}
                    </div>
                </InlineHint>
            ) : (
                <div style={{display: "flex", flexDirection: "column", gap: "4px"}}>
                    <input
                        type="text"
                        ref={inputRef}
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        style={{width: "100%"}}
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
