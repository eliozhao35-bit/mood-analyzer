"use client";

import { useEffect, useRef } from "react";
import * as faceapi from "face-api.js";

type EmotionScores = {
  neutral: number;
  happy: number;
  sad: number;
  angry: number;
  fearful: number;
  disgusted: number;
  surprised: number;
};

type CameraFeedProps = {
  onEmotionChange: (emotion: string) => void;
  onScoresChange: (scores: EmotionScores) => void;
  onFaceDetected: (detected: boolean) => void;
};

export default function CameraFeed({
  onEmotionChange,
  onScoresChange,
  onFaceDetected,
}: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    async function initialize() {
      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
      await faceapi.nets.faceExpressionNet.loadFromUri("/models");

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
        });

      const video = videoRef.current;
      if (!video) return;

      video.srcObject = stream;

      video.onplaying = () => {
        intervalId = setInterval(async () => {
          const detection = await faceapi
            .detectSingleFace(
              video,
              new faceapi.TinyFaceDetectorOptions({
                inputSize: 224,
                scoreThreshold: 0.5,
              })
            )
            .withFaceExpressions();

          if (!detection) {
            onFaceDetected(false);
            return;
          }

          onFaceDetected(true);

          const scores =
            detection.expressions as EmotionScores;

          const strongest =
            Object.entries(scores).sort(
              (a, b) => Number(b[1]) - Number(a[1])
            )[0];

          onEmotionChange(strongest[0]);
          onScoresChange(scores);
        }, 1000);
      };
    }

    initialize();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [
    onEmotionChange,
    onScoresChange,
    onFaceDetected,
  ]);

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      playsInline
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }}
    />
  );
}