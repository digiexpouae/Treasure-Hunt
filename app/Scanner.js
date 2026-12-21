"use client";

import { useEffect, useRef, useState } from "react";
import { STOPS } from "./stops";

const SCAN_EVERY_MS = 150;
const MAX_SIZE = 640; // shrink frames so older phones keep up

// Finds the stall for a scanned link such as https://example.com/s/k7m2xq
function stallFromText(text) {
  const match = text.trim().match(/\/s\/([a-z0-9]+)\/?$/i);
  return match && STOPS.find((s) => s.code === match[1].toLowerCase());
}

function cameraProblem(error) {
  if (error?.name === "NotAllowedError") {
    return "Camera access is blocked. Allow the camera for this site in your browser settings, then try again.";
  }
  if (error?.name === "NotFoundError") return "No camera was found on this device.";
  if (error?.name === "NotReadableError") {
    return "The camera is being used by another app. Close that app, then try again.";
  }
  return "The camera could not be opened.";
}

// Full-screen camera. Calls onFound once the QR code of `target` is scanned.
export default function Scanner({ target, onFound, onClose }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const onFoundRef = useRef(onFound);
  const [attempt, setAttempt] = useState(0);
  const [live, setLive] = useState(false);
  const [problem, setProblem] = useState(null);
  const [hint, setHint] = useState("");

  useEffect(() => {
    onFoundRef.current = onFound;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let stopped = false;
    let stream = null;
    let timer = null;

    function stop() {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    }

    async function start() {
      try {
        // Browsers only offer the camera on https:// pages and localhost.
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera not available");
        const [{ default: jsQR }, camera] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: "environment" } },
          }),
        ]);
        stream = camera;
        if (stopped) return stop(); // closed while permission was being asked

        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();
        if (stopped) return;
        setLive(true);

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        const scan = () => {
          if (video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth) {
            const scale = Math.min(1, MAX_SIZE / Math.max(video.videoWidth, video.videoHeight));
            canvas.width = Math.round(video.videoWidth * scale);
            canvas.height = Math.round(video.videoHeight * scale);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const text = jsQR(frame.data, frame.width, frame.height, {
              inversionAttempts: "dontInvert",
            })?.data;

            if (text) {
              const stall = stallFromText(text);
              if (stall?.id === target.id) {
                stop();
                onFoundRef.current(stall.code);
                return;
              }
              setHint(
                stall
                  ? `This is ${stall.name}. Please go to ${target.name}.`
                  : "This is not a Treasure Hunt QR code.",
              );
            }
          }
          timer = setTimeout(scan, SCAN_EVERY_MS);
        };
        scan();
      } catch (error) {
        if (stopped) return;
        stop();
        setLive(false);
        setProblem(cameraProblem(error));
      }
    }

    start();
    return stop;
  }, [attempt, target]);

  function retry() {
    setProblem(null);
    setAttempt(attempt + 1);
  }

  return (
    <dialog
      ref={dialogRef}
      className="scanner"
      aria-labelledby="scanner-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="scanner-top">
        <h2 id="scanner-title">Scan the QR code at {target.name}</h2>
        <button className="link" onClick={onClose}>
          Close
        </button>
      </div>
      {problem ? (
        <div className="scanner-problem" role="alert">
          <p>{problem}</p>
          <p>You can also scan the QR code with your phone’s own camera app.</p>
          <button className="primary" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="scanner-view">
            <video ref={videoRef} muted playsInline />
            {live && <div className="scanner-frame" />}
          </div>
          <p className="scanner-hint" role="status">
            {hint || (live ? "Hold the QR code inside the square." : "Allow camera access to scan.")}
          </p>
        </>
      )}
    </dialog>
  );
}
