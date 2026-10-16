import React from 'react';
import { t } from '../utils/lang';

interface ActionsProps {
    onSave: () => void;
    onCancel: () => void;
    onClear?: () => void;
}

export const Actions: React.FC<ActionsProps> = ({ onSave, onCancel, onClear }) => {
    return (
        <div style={{ marginTop: 4 }}>

            {onClear && (
                <button
                    style={{ marginRight: 4 }}
                    className="inline-save btn btn-xs btn-warning rounded"
                    title={t("clear")}
                    onClick={onClear}
                >
                    <i className="fa fa-refresh"></i>
                </button>
            )}

            <button
                style={{ marginRight: 4 }}
                className="inline-save btn btn-xs btn-success rounded"
                title={t("save")}
                onClick={onSave}
            >
                <i className="fa fa-check"></i>
            </button>

            <button
                className="inline-cancel btn btn-xs btn-secondary rounded"
                title={t("cancel")}
                onClick={onCancel}
            >
                <i className="fa fa-times"></i>
            </button>

        </div>
    );
};