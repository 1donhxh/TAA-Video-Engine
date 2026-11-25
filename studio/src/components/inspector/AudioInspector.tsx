import { useState } from "react";
import { AUDIO } from "@engine/config/audio";
import { recordedNarrationFrames } from "@engine/audio/recordedNarrationFrames";
import type { AudioConfig } from "@engine/types/audio";
import type { SceneConfig } from "@engine/types/scene";
import Panel from "../ui/Panel";
import NumberField from "../ui/NumberField";
import { readRecordedNarration } from "../../utils/readRecordedNarration";
import { parseSrt } from "../../utils/parseSrt";
import RecordedCaptionEditor from "./RecordedCaptionEditor";

const effects = ["click", "ding", "pop", "whoosh"];
const bundledMusic = "audio/music/test-ambient.mp3";
type SceneAudioPatch = Pick<SceneConfig, "recordedNarration" | "soundEffects">;

export default function AudioInspector({ scene, settings, sceneFrames, fps, currentSceneFrame, onSceneChange, onSettingsChange, onBack }: {
    scene: SceneConfig;
    settings?: AudioConfig;
    sceneFrames: number;
    fps: number;
    currentSceneFrame: () => number;
    onSceneChange: (changes: Partial<SceneAudioPatch> | ((scene: SceneConfig) => Partial<SceneAudioPatch>)) => void;
    onSettingsChange: (update: (settings: AudioConfig) => AudioConfig) => void;
    onBack: () => void;
}) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [effectName, setEffectName] = useState(effects[0]);
    const [musicLoading, setMusicLoading] = useState(false);
    const [musicError, setMusicError] = useState("");
    const music = { ...AUDIO.music, ...settings?.music };
    const narration = { ...AUDIO.narration, ...settings?.narration };
    const sfx = { ...AUDIO.soundEffects, ...settings?.soundEffects };
    const recording = scene.recordedNarration;
    const trim = recording ? recordedNarrationFrames(recording, fps) : null;
    const updateTrim = (edge: "in" | "out" | "reset", frame = 0) => onSceneChange((latest) => {
        const current = latest.recordedNarration;
        if (!current || current.src !== recording?.src) return {};
        const { from, to, sourceFrames } = recordedNarrationFrames(current, fps);
        const value = Math.round(frame);
        if (edge === "in" && value >= 0 && value < to) {
            return { recordedNarration: { ...current, trimIn: value / fps } };
        }
        if (edge === "out" && value > from && value <= sourceFrames) {
            return { recordedNarration: { ...current, trimOut: value === sourceFrames ? undefined : value / fps } };
        }
        if (edge === "reset") return { recordedNarration: { ...current, trimIn: undefined, trimOut: undefined } };
        return {};
    });
    const number = (label: string, value: number, max: number, onChange: (value: number) => void) =>
        <NumberField label={label} value={value} min={0} max={Math.max(max, value)} onChange={onChange} />;
    const updateMusic = (changes: AudioConfig["music"]) => onSettingsChange((audio) => ({
        ...audio, music: { ...audio.music, ...changes },
    }));

    return <Panel title="Audio" className="properties-inspector" actions={
        <button type="button" className="inspector-scene-button" onClick={onBack}>Properties</button>
    }>
        <section className="inspector-section">
            <h3>Narration · {scene.name}</h3>
            <label><span>Import recording</span><input type="file" accept=".mp3,.wav,.m4a,.ogg,.aac,.webm" disabled={loading}
                onChange={async (event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (!file) return;
                    setLoading(true);
                    setError("");
                    try { onSceneChange({ recordedNarration: await readRecordedNarration(file) }); }
                    catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to import narration."); }
                    finally { setLoading(false); }
                }} /></label>
            {loading && <p role="status">Reading recording…</p>}
            {error && <p role="alert">{error}</p>}
            {recording && trim && <>
                <p>{recording.name} · {(Math.min(sceneFrames, trim.to - trim.from) / fps).toFixed(2)} s in scene</p>
                <NumberField label="Trim in (source frame)" value={trim.from} min={0} max={trim.to - 1}
                    onChange={(value) => updateTrim("in", value)} />
                <NumberField label="Trim out (exclusive source frame)" value={trim.to} min={trim.from + 1}
                    max={trim.sourceFrames} onChange={(value) => updateTrim("out", value)} />
                <button type="button" className="inspector-scene-button"
                    disabled={trim.from === 0 && trim.to === trim.sourceFrames}
                    onClick={() => updateTrim("reset")}>Reset trim</button>
                <button type="button" className="inspector-scene-button"
                    onClick={() => onSceneChange({ recordedNarration: undefined })}>Remove recording</button>
                <label><span>Import captions (.srt)</span>
                    <input type="file" accept=".srt" onChange={async (event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (!file) return;
                        setError("");
                        try {
                            if (file.size > 256 * 1024) throw new Error("Choose a subtitle file up to 256 KB.");
                            const captions = parseSrt(await file.text());
                            onSceneChange((latest) => latest.recordedNarration?.src === recording.src
                                ? { recordedNarration: { ...latest.recordedNarration, captions } } : {});
                        } catch (failure) {
                            setError(failure instanceof Error ? failure.message : "Unable to import captions.");
                        }
                    }} />
                </label>
                <RecordedCaptionEditor recording={recording}
                    getSourceTime={() => {
                        const frame = trim.from + currentSceneFrame();
                        return frame < trim.to && frame / fps < recording.durationInSeconds ? frame / fps : null;
                    }}
                    onChange={(captions) => onSceneChange((latest) => latest.recordedNarration?.src === recording.src
                        ? { recordedNarration: { ...latest.recordedNarration, captions } } : {})} />
                {!!recording.captions?.length && <button type="button" className="inspector-scene-button"
                    onClick={() => onSceneChange((latest) => latest.recordedNarration?.src === recording.src
                        ? { recordedNarration: { ...latest.recordedNarration, captions: undefined } } : {})}>
                    Remove captions ({recording.captions.length})
                </button>}
            </>}
            <label><span>Enable narration</span><input type="checkbox" checked={narration.enabled}
                onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    onSettingsChange((audio) => ({ ...audio, narration: { ...audio.narration, enabled } }));
                }} /></label>
            {number("Narration volume (%)", narration.volume * 100, 100, (volume) =>
                onSettingsChange((audio) => ({ ...audio, narration: { ...audio.narration, volume: volume / 100 } })))}
        </section>
        <section className="inspector-section">
            <h3>Project music</h3>
            <label><span>Import music</span><input type="file" accept=".mp3,.wav,.m4a,.ogg,.aac,.webm" disabled={musicLoading}
                onChange={async (event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (!file) return;
                    setMusicError("");
                    setMusicLoading(true);
                    try {
                        const track = await readRecordedNarration(file);
                        updateMusic({ ...track, enabled: true });
                    } catch (failure) {
                        setMusicError(failure instanceof Error ? failure.message : "Unable to import music.");
                    } finally { setMusicLoading(false); }
                }} /></label>
            {musicLoading && <p role="status">Reading music…</p>}
            {musicError && <p role="alert">{musicError}</p>}
            <label><span>Music</span><select disabled={musicLoading} value={music.enabled ? music.src === bundledMusic ? "ambient" : music.src ? "custom" : "" : ""} onChange={(event) => {
                const choice = event.currentTarget.value;
                if (choice === "ambient") {
                    updateMusic({ src: bundledMusic, name: undefined, durationInSeconds: undefined, enabled: true });
                } else {
                    updateMusic({ enabled: choice === "custom" });
                }
            }}>
                <option value="">Off</option>
                <option value="ambient">Ambient</option>
                {music.src && music.src !== bundledMusic && <option value="custom">{music.name ?? music.src.split("/").pop()}</option>}
            </select></label>
            {number("Music volume (%)", music.volume * 100, 100, (volume) => updateMusic({ volume: volume / 100 }))}
            <NumberField label="Fade in (seconds)" value={music.fadeInSeconds} min={0}
                max={Math.max(60, music.fadeInSeconds)} step={0.1} onChange={(fadeInSeconds) => updateMusic({ fadeInSeconds })} />
            <NumberField label="Fade out (seconds)" value={music.fadeOutSeconds} min={0}
                max={Math.max(60, music.fadeOutSeconds)} step={0.1} onChange={(fadeOutSeconds) => updateMusic({ fadeOutSeconds })} />
            <label><span>Loop</span><input type="checkbox" checked={music.loop}
                onChange={(event) => updateMusic({ loop: event.currentTarget.checked })} /></label>
            <label><span>Lower music during narration</span><input type="checkbox" checked={music.duckingEnabled}
                onChange={(event) => updateMusic({ duckingEnabled: event.currentTarget.checked })} /></label>
        </section>
        <section className="inspector-section">
            <h3>Sound effects · {scene.name}</h3>
            <label><span>Enable sound effects</span><input type="checkbox" checked={sfx.enabled}
                onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    onSettingsChange((audio) => ({ ...audio, soundEffects: { ...audio.soundEffects, enabled } }));
                }} /></label>
            <label><span>Effect</span><select value={effectName} onChange={(event) => setEffectName(event.target.value)}>
                {effects.map((name) => <option key={name}>{name}</option>)}
            </select></label>
            <button type="button" className="inspector-scene-button" onClick={() => {
                const effect = { id: crypto.randomUUID(), src: `audio/sfx/${effectName}.wav`, start: currentSceneFrame() };
                onSceneChange((latest) => ({ soundEffects: [...(latest.soundEffects ?? []), effect] }));
            }}>Add at playhead</button>
            {(scene.soundEffects ?? []).map((effect) => {
                const name = effect.src.split("/").pop() ?? effect.id;
                const update = (changes: { start?: number; volume?: number }) => onSceneChange((latest) => ({
                    soundEffects: latest.soundEffects?.map((item) => item.id === effect.id ? { ...item, ...changes } : item),
                }));
                return <div key={effect.id}>
                    <strong>{name}</strong>
                    {number("Start frame", effect.start ?? 0, sceneFrames - 1, (start) => update({ start: Math.round(start) }))}
                    {number("Volume (%)", (effect.volume ?? sfx.volume) * 100, 100, (volume) => update({ volume: volume / 100 }))}
                    <button type="button" className="inspector-scene-button" onClick={() =>
                        onSceneChange((latest) => ({ soundEffects: latest.soundEffects?.filter((item) => item.id !== effect.id) }))
                    }>Remove {name}</button>
                </div>;
            })}
        </section>
    </Panel>;
}
