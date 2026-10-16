import React from 'react';
import { t } from '../utils/lang';

interface ActionsProps {
    onSave: () => void;
    onCancel: () => void;
    onClear?: () => void;
    /** keyboard shortcut advertised in the save button's tooltip */
    saveShortcut?: string;
    /** a save is in flight: no second one until it settles */
    disabled?: boolean;
}

export const Actions: React.FC<ActionsProps> = ({ onSave, onCancel, onClear, saveShortcut, disabled }) => {
    return (
        <div style={{ marginTop: 4 }}>

            {onClear && (
                <button
                    style={{ marginRight: 4 }}
                    className="inline-save btn btn-xs btn-warning rounded"
                    title={t("clear")}
                    onClick={onClear}
                    disabled={disabled}
                >
                    <i className="fa fa-refresh"></i>
                </button>
            )}

            <button
                style={{ marginRight: 4 }}
                className="inline-save btn btn-xs btn-success rounded"
                title={saveShortcut ? `${t("save")} (${saveShortcut})` : t("save")}
                onClick={onSave}
                disabled={disabled}
            >
                <i className="fa fa-check"></i>
            </button>

            <button
                className="inline-cancel btn btn-xs btn-secondary rounded"
                title={t("cancel")}
                onClick={onCancel}
                disabled={disabled}
            >
                <i className="fa fa-times"></i>
            </button>

        </div>
    );
};