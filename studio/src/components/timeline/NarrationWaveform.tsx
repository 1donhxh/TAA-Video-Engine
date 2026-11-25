import { useEffect, useRef, useState } from "react";

const peakCount = 1024;

export function waveformPeaks(channels: Float32Array[]) {
    const length = channels[0]?.length ?? 0;
    const peaks = new Float32Array(Math.min(length, peakCount));
    for (const channel of channels) {
        for (let sample = 0; sample < length; sample++) {
            const index = Math.floor(sample * peaks.length / length);
            peaks[index] = Math.max(peaks[index], Math.abs(channel[sample]));
        }
    }
    return peaks;
}

type Waveform = { src: string; duration: number; peaks: Float32Array };

// Decode one recording at a time, and keep only its peak envelope after decoding.
let decodeQueue = Promise.resolve();

export default function NarrationWaveform({ src, start, duration }: {
    src: string;
    start: number;
    duration: number;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [waveform, setWaveform] = useState<Waveform | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof AudioContext === "undefined") return;
        let active = true;
        const decode = () => {
            decodeQueue = decodeQueue.then(async () => {
                if (!active) return;
                let audio: AudioContext | undefined;
                try {
                    const bytes = await (await fetch(src)).arrayBuffer();
                    if (!active) return;
                    audio = new AudioContext();
                    const buffer = await audio.decodeAudioData(bytes);
                    if (!active) return;
                    const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
                    setWaveform({ src, duration: buffer.duration, peaks: waveformPeaks(channels) });
                } catch {
                    // A recording can still play when its format is unsupported by Web Audio.
                } finally {
                    if (audio) await audio.close().catch(() => undefined);
                }
            });
        };
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            observer.disconnect();
            decode();
        });
        observer.observe(canvas);
        return () => { active = false; observer.disconnect(); };
    }, [src]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;
        const { width, height } = canvas;
        context.clearRect(0, 0, width, height);
        if (!waveform || waveform.src !== src || !waveform.peaks.length) return;

        const { peaks } = waveform;
        context.fillStyle = "#aabaff";
        for (let x = 0; x < width; x++) {
            const left = (start + duration * x / width) / waveform.duration * peaks.length;
            const right = (start + duration * (x + 1) / width) / waveform.duration * peaks.length;
            let peak = 0;
            for (let index = Math.floor(left); index < Math.min(peaks.length, Math.ceil(right)); index++) {
                peak = Math.max(peak, peaks[index]);
            }
            const bar = Math.max(1, Math.min(1, peak) * height);
            context.fillRect(x, (height - bar) / 2, 1, bar);
        }
    }, [waveform, src, start, duration]);

    return <canvas ref={canvasRef} className="narration-waveform" width={256} height={24} aria-hidden="true" />;
}
