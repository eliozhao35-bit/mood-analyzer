"use client";

import { useEffect, useState } from "react";
import CameraFeed from "../components/CameraFeed";

type EmotionScores = {
  neutral: number;
  happy: number;
  sad: number;
  angry: number;
  fearful: number;
  disgusted: number;
  surprised: number;
};

const defaultScores: EmotionScores = {
  neutral: 0,
  happy: 0,
  sad: 0,
  angry: 0,
  fearful: 0,
  disgusted: 0,
  surprised: 0,
};

export default function Home() {
  const [emotion, setEmotion] = useState("WAITING");
  const [scores, setScores] = useState<EmotionScores>(defaultScores);
  const [seconds, setSeconds] = useState(0);
  const [faceDetected, setFaceDetected] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const secondsPart = totalSeconds % 60;

    return `${minutes.toString().padStart(2, "0")}:${secondsPart
      .toString()
      .padStart(2, "0")}`;
  };

  return (
    <main className="container">
      <div className="header">
        <h1>MOOD ANALYZER</h1>
        <p>Facial Expression Analysis Interface</p>
      </div>

      <div className="grid">
        <div className="panel camera">
          <CameraFeed
            onEmotionChange={setEmotion}
            onScoresChange={setScores}
            onFaceDetected={setFaceDetected}
          />

          <div className="camera-label">LIVE ANALYSIS</div>
          <div className="scan-line"></div>
        </div>

        <div className="panel stats">
          <h2>EMOTION SIGNALS</h2>

          <div className="system-status">
            <div>SYSTEM STATUS</div>
            <div>ONLINE</div>
            <div>SESSION: {formatTime(seconds)}</div>
            <div>
              {faceDetected ? "FACE TRACKED" : "SEARCHING..."}
            </div>
          </div>

          <EmotionBar label="NEUTRAL" value={scores.neutral} />
          <EmotionBar label="HAPPY" value={scores.happy} />
          <EmotionBar label="SAD" value={scores.sad} />
          <EmotionBar label="ANGRY" value={scores.angry} />
          <EmotionBar label="FEARFUL" value={scores.fearful} />
          <EmotionBar label="DISGUSTED" value={scores.disgusted} />
          <EmotionBar label="SURPRISED" value={scores.surprised} />

          <div className="state">
            <p>CURRENT STATE</p>
            <h3>{emotion.toUpperCase()}</h3>
          </div>
        </div>
      </div>
    </main>
  );
}

function EmotionBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const percent = Math.round(value * 100);

  return (
    <div className="emotion-row">
      <div className="emotion-label">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>

      <div className="emotion-track">
        <div className="emotion-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}