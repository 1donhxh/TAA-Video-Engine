import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";

type ProfileCatalog = {
    default: string;
    profiles: { name: string; description: string; scale: number }[];
};

export default function ProductionProfilesDialog({ onClose, onExport, busy }: {
    onClose: () => void;
    onExport: (profile: string) => void;
    busy: boolean;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [catalog, setCatalog] = useState<ProfileCatalog>();
    const [unavailable, setUnavailable] = useState(false);
    const [selection, setSelection] = useState("");

    useEffect(() => {
        const dialog = dialogRef.current;
        const controller = new AbortController();
        dialog?.showModal();
        void fetch("/__taa/export/profiles", { signal: controller.signal })
            .then(async (response) => {
                if (!response.ok) throw new Error("Production profiles unavailable");
                const result: ProfileCatalog = await response.json();
                if (!Array.isArray(result.profiles) || !result.profiles.some((profile) => profile.name === result.default)) {
                    throw new Error("Invalid production profiles");
                }
                setSelection(result.default);
                setCatalog(result);
            })
            .catch(() => {
                if (!controller.signal.aborted) setUnavailable(true);
            });
        return () => {
            controller.abort();
            dialog?.close();
        };
    }, []);

    return (
        <dialog ref={dialogRef} className="studio-dialog" aria-labelledby="production-profiles-title"
            onCancel={(event) => { event.preventDefault(); onClose(); }}>
            <div className="studio-dialog-header">
                <h2 id="production-profiles-title">Python production profiles</h2>
            </div>
            <div className="studio-dialog-content">
                {unavailable && <p role="alert">Production profiles are unavailable. Check that Python is on PATH in the Studio terminal, then reopen this dialog.</p>}
                {!catalog && !unavailable && <p role="status">Loading production profiles…</p>}
                {catalog && <fieldset disabled={busy}>
                    <legend>Choose a production profile</legend>
                    {catalog.profiles.map((profile) => (
                        <label key={profile.name} style={{ display: "block" }}>
                            <input type="radio" name="production-profile" value={profile.name}
                                checked={selection === profile.name} onChange={() => setSelection(profile.name)} />
                            {" "}
                            <strong>{profile.name}{profile.name === catalog.default ? " (default)" : ""}</strong>
                            {" · "}{profile.scale}× resolution scale — {profile.description}
                        </label>
                    ))}
                </fieldset>}
            </div>
            <div className="studio-dialog-footer">
                <Button onClick={onClose}>Close</Button>
                <Button variant="primary" disabled={!catalog || !selection || busy} onClick={() => {
                    onExport(selection);
                    onClose();
                }}>Start Python export</Button>
            </div>
        </dialog>
    );
}
