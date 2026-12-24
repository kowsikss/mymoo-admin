import React, { useRef, useEffect, useState, useCallback } from "react";
import "./MuzzleEnrollment.css";

const API_BASE =
  (import.meta.env.VITE_BOVINEID_API_URL || "https://muzzle.ecowshala.com").replace(/\/+$/, "");

async function saveFeedback(entry) {
  const response = await fetch(`${API_BASE}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scan_id: entry.result.scan_id,
      feedback: entry.vote === "yes",
    }),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Unable to save feedback");
  }
}

/* ─── Guide stage configuration ─── */
const GUIDE_CONFIG = {
  searching: {
    stroke: '#14B8A6',
    glow: 'drop-shadow(0 0 4px rgba(20,184,166,0.5))',
    text: 'Searching for muzzle…',
    dimOpacity: 0,
  },
  detected: {
    stroke: '#14B8A6',
    glow: 'drop-shadow(0 0 6px rgba(20,184,166,0.7))',
    text: 'Muzzle detected',
    dimOpacity: 0.4,
  },
  aligning: {
    stroke: '#EAB308',
    glow: 'drop-shadow(0 0 10px rgba(234,179,8,0.8))',
    text: 'Detecting…',
    dimOpacity: 0.4,
  },
  aligned: {
    stroke: '#22C55E',
    glow: 'drop-shadow(0 0 10px rgba(34,197,94,0.8))',
    text: 'Hold steady…',
    dimOpacity: 0.42,
  },
  locking: {
    stroke: '#22C55E',
    glow: 'drop-shadow(0 0 14px rgba(34,197,94,0.9))',
    text: 'Locking…',
    dimOpacity: 0.42,
  },
  capturing: {
    stroke: '#22C55E',
    glow: 'drop-shadow(0 0 10px rgba(34,197,94,0.6))',
    text: 'Processing…',
    dimOpacity: 0.42,
  },
};

/* ─── Spinner ─── */
function Spinner({ size = 28, color = '#0F766E' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" style={{ animation: 'spin 0.8s linear infinite', display: 'block' }}>
      <circle cx="14" cy="14" r="11" fill="none" stroke="#E2E8F0" strokeWidth="3" />
      <path d="M14 3 A11 11 0 0 1 25 14" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* ─── Confidence bar ─── */
function ConfBar({ value }) {
  const pct = parseFloat(value)
  const color = pct >= 80 ? '#22C55E' : pct >= 60 ? '#F59E0B' : '#EF4444'
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ height: 6, background: '#E2E8F0', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.8s ease' }} />
      </div>
    </div>
  )
}

/* ─── Feedback widget ─── */
function FeedbackWidget({ result }) {
  const [voted, setVoted] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  async function vote(v) {
    if (voted || saving) return
    setSaving(true)
    setError("")
    try {
      await saveFeedback({ result, vote: v })
      setVoted(v)
    } catch (err) {
      setError(err.message || "Feedback could not be saved. Please try again.")
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="feedback-row">
      <span className="feedback-label">Was this result correct?</span>
      <div className="feedback-btns">
        <button type="button"
          className={`fb-btn ${voted === 'yes' ? 'fb-yes-active' : ''}`}
          onClick={() => vote('yes')}
          disabled={voted !== null || saving}
          aria-label="Yes, correct"
        >
          👍 Yes
        </button>
        <button type="button"
          className={`fb-btn ${voted === 'no' ? 'fb-no-active' : ''}`}
          onClick={() => vote('no')}
          disabled={voted !== null || saving}
          aria-label="No, incorrect"
        >
          👎 No
        </button>
      </div>
      {saving && <p className="feedback-thanks">Saving feedback…</p>}
      {voted && <p className="feedback-thanks">{voted === 'yes' ? 'Thanks for confirming!' : 'Noted — we\'ll improve.'}</p>}
      {error && <p role="alert" className="feedback-thanks">{error}</p>}
    </div>
  )
}

/* ─── Result: Success ─── */
function ResultSuccess({ data, onRescan }) {
  return (
    <div className="result-card fade-in">
     <div className="save-banner">
      <span className="save-icon">✓</span>
       <div>
       <p className="save-title">Muzzle image saved successfully</p>
       <p className="save-sub">
        The image has been stored for biometric enrollment.
       </p>
      </div>
      </div>
      {data.crop && <img src={data.crop} alt="Cropped muzzle" className="crop-img" />}
      <div className="metrics">
        <div className="metric-row">
          <span className="metric-label">Detection Confidence</span>
          <span className="metric-value mono">{data.detectionConfidence}%</span>
        </div>
        <ConfBar value={data.detectionConfidence} />
        <div className="metric-row" style={{ marginTop: 14 }}>
          <span className="metric-label">Quality Assessment</span>
          <span className={`badge badge-${(data.quality || "good").toLowerCase()}`}>{data.quality || "Good"}</span>
        </div>
        <div className="metric-row" style={{ marginTop: 10 }}>
          <span className="metric-label">Quality Confidence</span>
          <span className="metric-value mono">{data.qualityConfidence}%</span>
        </div>
        <ConfBar value={data.qualityConfidence} />
      </div>
      <FeedbackWidget result={data} />
      <button type="button" className="btn-primary" onClick={onRescan}>Scan Another</button>
    </div>
  )
}

/* ─── Result: Rejected ─── */
function ResultRejected({ data, onRescan }) {
  return (
    <div className="result-card fade-in">
      <div className="save-banner">
      <span className="save-icon">✓</span>
       <div>
       <p className="save-title">Muzzle image saved successfully</p>
       <p className="save-sub">
        The image has been stored for biometric enrollment.
       </p>
      </div>
      </div>
      <div className="result-header rejected-header">
        <span className="result-icon warn">⚠</span>
        <div>
          <p className="result-title">Poor Quality Image</p>
          <p className="result-sub">Not suitable for enrollment</p>
        </div>
      </div>
      {data.crop && <img src={data.crop} alt="Cropped muzzle" className="crop-img" />}
      <div className="metrics">
        <div className="metric-row">
          <span className="metric-label">Quality Assessment</span>
          <span className="badge badge-poor">POOR</span>
        </div>
        <div className="metric-row" style={{ marginTop: 12 }}>
          <span className="metric-label">Reason</span>
          <span className="metric-value">{data.reason}</span>
        </div>
      </div>
      <div className="tips-box">
        <p className="tips-title">Try the following:</p>
        <ul className="tips-list">
          <li>Move the camera closer to the muzzle</li>
          <li>Ensure adequate, even lighting</li>
          <li>Keep the muzzle centered in frame</li>
          <li>Hold the device steady while capturing</li>
        </ul>
      </div>
      <FeedbackWidget result={data} />
      <button type="button" className="btn-primary" onClick={onRescan}>Retake</button>
    </div>
  )
}

/* ─── Result: No detection ─── */
function ResultNoDetection({ onRescan }) {
  return (
    <div className="result-card fade-in">
      <div className="save-banner">
        <span className="save-icon">✓</span>
        <div>
         <p className="save-title">Muzzle image saved successfully</p>
         <p className="save-sub">
         The image has been stored for biometric enrollment.
         </p>
       </div>
      </div>
      <div className="result-header no-det-header">
        <span className="result-icon fail">✕</span>
        <div>
          <p className="result-title">No Muzzle Detected</p>
          <p className="result-sub">Could not locate a muzzle in the image</p>
        </div>
      </div>
      <div className="tips-box">
        <p className="tips-title">Try the following:</p>
        <ul className="tips-list">
          <li>Move closer — fill the frame with the muzzle</li>
          <li>Center the muzzle within the guide corners</li>
          <li>Reduce busy or cluttered backgrounds</li>
          <li>Check for adequate lighting on the subject</li>
        </ul>
      </div>
      <button type="button" className="btn-primary" onClick={onRescan}>Try Again</button>
    </div>
  )
}




/* Embedded full-featured reference enrollment flow. */
export default function MuzzleEnrollment({ onEnrollmentResult }) {
  // Embedded component state
  const [state, setState] = useState("camera");
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState(false);
  const [isMirrored, setIsMirrored] = useState(false);

  // ─── Guide stage state machine ───
  const [guideStage, setGuideStage] = useState('searching')
  const guideStageRef = useRef('searching')
  const stableDetectionRef = useRef(0)
  const stableAlignedRef = useRef(0)
  const lockingTimerRef = useRef(null)

  // ─── Capture state ───
  const isCapturingRef = useRef(false)
  const [showFlash, setShowFlash] = useState(false)

  // ─── Preview loop refs ───
  const previewCanvasRef = useRef(document.createElement("canvas"))
  const previewTimeoutRef = useRef(null)
  const isPreviewRunningRef = useRef(false)
  const previewFrameRef = useRef(null)
  const performCaptureRef = useRef(null)

  // ─── Derived ───
  const showCamera = state === 'camera' || state === 'processing'
  const guideConfig = GUIDE_CONFIG[guideStage] || GUIDE_CONFIG.searching

  // Helper to update guide stage (ref + state)
  const updateGuideStage = (stage) => {
    guideStageRef.current = stage
    setGuideStage(stage)
  }

  // ═══════════════════════════════════════════════════
  // PERFORM CAPTURE (unified for auto + manual)
  // ═══════════════════════════════════════════════════
  const performCapture = async () => {
    if (isCapturingRef.current) return
    isCapturingRef.current = true
    isPreviewRunningRef.current = false

    // Clear pending timers
    if (lockingTimerRef.current) {
      clearTimeout(lockingTimerRef.current)
      lockingTimerRef.current = null
    }
    if (previewTimeoutRef.current) {
      clearTimeout(previewTimeoutRef.current)
    }

    // Flash + freeze
    updateGuideStage('capturing')
    setShowFlash(true)
    setTimeout(() => setShowFlash(false), 300)

    if (videoRef.current) videoRef.current.pause()

    setState('processing')

    const video = videoRef.current
    if (!video) {
      isCapturingRef.current = false
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    canvas.toBlob(async (blob) => {
      if (!blob) {
        // Recovery: go back to camera
        setState('camera')
        updateGuideStage('searching')
        stableDetectionRef.current = 0
        stableAlignedRef.current = 0
        isCapturingRef.current = false
        if (videoRef.current) videoRef.current.play()
        isPreviewRunningRef.current = true
        previewFrameRef.current?.()
        return
      }

      const file = new File([blob], 'scan.png', { type: 'image/png' })
      const formData = new FormData()
      formData.append('file', file)

      try {
        const response = await fetch(`${API_BASE}/scan`, {
          method: 'POST',
          body: formData
        })
        const data = await response.json()

        if (!data.success) {
          setResult(null)
          onEnrollmentResult?.(null)
          setState('no_detection')
          return
        }

        const uiResult = {
          scan_id: data.scan_id,
          filename: data.filename || "",
          crop: data.crop_b64 ? `data:image/png;base64,${data.crop_b64}` : null,
          detectionConfidence: Math.round(data.det_confidence * 100),
          qualityConfidence: Math.round(data.cls_confidence * 100),
          quality: data.class_name,
          isViable: data.is_viable,
          reason: data.class_name === 'poor'
            ? 'Low resolution or blurry pattern'
            : data.class_name === 'bad'
              ? 'Incorrect muzzle position or angle'
              : 'Not suitable for enrollment'
        }

        setResult(uiResult)
        onEnrollmentResult?.(uiResult)
        setState(data.is_viable ? 'success' : 'rejected')
      } catch (err) {
        console.error('Capture error:', err)
        setResult(null)
        onEnrollmentResult?.(null)
        setState('no_detection')
      }
    }, 'image/png')
  }

  performCaptureRef.current = performCapture

  // ═══════════════════════════════════════════════════
  // PREVIEW FRAME LOOP (drives the state machine)
  // ═══════════════════════════════════════════════════
  const previewFrame = async () => {

console.log("▶ previewFrame running");

    if (!videoRef.current || isCapturingRef.current) return

      const video = videoRef.current


console.log("readyState =", video.readyState);
console.log("video size =", video.videoWidth, video.videoHeight);

    if (video.readyState < video.HAVE_ENOUGH_DATA) {
      if (isPreviewRunningRef.current) {
        previewTimeoutRef.current = setTimeout(() => previewFrameRef.current?.(), 200)
      }
      return
    }

    const canvas = previewCanvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    
    canvas.toBlob(async (blob) => {
      if (!blob || isCapturingRef.current) return

      const file = new File([blob], 'preview.png', { type: 'image/png' })
      const formData = new FormData()
      formData.append('file', file)

      try {
        const response = await fetch(`${API_BASE}/preview`, {
          method: 'POST',
          body: formData
        })
        const data = await response.json()

        if (isCapturingRef.current) return

        // ─── State machine transitions ───
        if (!data.detected) {
          // Lost detection — cancel locking, reset everything
          if (lockingTimerRef.current) {
            clearTimeout(lockingTimerRef.current)
            lockingTimerRef.current = null
          }
          stableDetectionRef.current = 0
          stableAlignedRef.current = 0
          updateGuideStage('searching')
        } else {
          stableDetectionRef.current++

          if (data.ready) {
            stableAlignedRef.current++
          } else {
            stableAlignedRef.current = 0
            // Lost sharpness — cancel locking if active
            if (lockingTimerRef.current) {
              clearTimeout(lockingTimerRef.current)
              lockingTimerRef.current = null
            }
          }

          // Determine stage from counters
          if (stableAlignedRef.current >= 7 && guideStageRef.current !== 'locking') {
            // Enter locking — schedule auto-capture after pulse
            updateGuideStage('locking')
            lockingTimerRef.current = setTimeout(() => {
              performCaptureRef.current?.()
            }, 800)
          } else if (guideStageRef.current === 'locking' && data.ready) {
            // Stay in locking, timer is ticking
          } else if (stableAlignedRef.current >= 1) {
            updateGuideStage('aligned')
          } else if (stableDetectionRef.current >= 3) {
            updateGuideStage('aligning')
          } else {
            updateGuideStage('detected')
          }
        }

        // Schedule next preview frame
        if (isPreviewRunningRef.current && !isCapturingRef.current) {
          previewTimeoutRef.current = setTimeout(() => previewFrameRef.current?.(), 150)
        }
      } catch (err) {
        console.error('Preview error:', err)
        // Retry after longer delay on error
        if (isPreviewRunningRef.current && !isCapturingRef.current) {
          previewTimeoutRef.current = setTimeout(() => previewFrameRef.current?.(), 500)
        }
      }
    }, 'image/png')
  }

  previewFrameRef.current = previewFrame

  // ═══════════════════════════════════════════════════
  // CAMERA LIFECYCLE
  // ═══════════════════════════════════════════════════
  useEffect(() => {
    let active = true
    let localStream = null

    async function startCamera() {
      if (!showCamera) return

      try {
        setCameraError(false)

        const constraints = {
          video: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        }

        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints)

        if (active) {
          localStream = mediaStream
          setStream(mediaStream)
        } else {
          mediaStream.getTracks().forEach(track => track.stop())
        }
      } catch (err) {
        console.error("Camera access error:", err)
        if (active) setCameraError(true)
      }
    }

    startCamera()

    return () => {
      active = false

      if (localStream) {
        localStream.getTracks().forEach(track => track.stop())
      }

      setStream(null)
      isPreviewRunningRef.current = false

      if (previewTimeoutRef.current)
        clearTimeout(previewTimeoutRef.current)

      if (lockingTimerRef.current) {
        clearTimeout(lockingTimerRef.current)
        lockingTimerRef.current = null
      }
    }
  }, [showCamera])

  // Bind stream to video element
  useEffect(() => {
    if (!stream || !videoRef.current) return

    const video = videoRef.current

    video.srcObject = stream

    video.onloadedmetadata = async () => {
      try {
        await video.play()
      } catch (e) {
        console.error("Video play failed", e)
      }

      isPreviewRunningRef.current = true
      previewFrameRef.current?.()
    }

    const videoTrack = stream.getVideoTracks()[0]

    if (videoTrack) {
      const settings = videoTrack.getSettings()
      const shouldMirror = settings.facingMode !== 'environment'
      setIsMirrored(shouldMirror)
    } else {
      setIsMirrored(true)
    }
  }, [stream])

  // ═══════════════════════════════════════════════════
  // FILE UPLOAD CAPTURE
  // ═══════════════════════════════════════════════════
  const handleFileCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    isPreviewRunningRef.current = false;
    if (previewTimeoutRef.current) clearTimeout(previewTimeoutRef.current);
    if (lockingTimerRef.current) {
      clearTimeout(lockingTimerRef.current);
      lockingTimerRef.current = null;
    }

    setState("processing");
    updateGuideStage("capturing");
    if (videoRef.current) videoRef.current.pause();

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_BASE}/scan`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.detail || data?.message || "Muzzle scan failed.");
      }

      if (!data.success) {
        setResult(null);
        onEnrollmentResult?.(null);
        setState("no_detection");
        return;
      }

      const uiResult = {
        scan_id: data.scan_id,
        filename: data.filename || "",
        crop: data.crop_b64
          ? `data:image/png;base64,${data.crop_b64}`
          : null,
        detectionConfidence: Math.round(data.det_confidence * 100),
        qualityConfidence: Math.round(data.cls_confidence * 100),
        quality: data.class_name,
        isViable: data.is_viable,
        reason:
          data.class_name === "poor"
            ? "Low resolution or blurry pattern"
            : data.class_name === "bad"
              ? "Incorrect muzzle position or angle"
              : "Not suitable for enrollment",
      };

      setResult(uiResult);
      onEnrollmentResult?.(uiResult);
      setState(data.is_viable ? "success" : "rejected");
    } catch (err) {
      console.error("Muzzle file scan error:", err);
      onEnrollmentResult?.(null);
      setState("no_detection");
    } finally {
      // Allow the same image to be selected again after a failed scan.
      e.target.value = "";
    }
  };

  // ═══════════════════════════════════════════════════
  // RESCAN
  // ═══════════════════════════════════════════════════
  const rescan = useCallback(() => {
    setState('camera')
    setResult(null)
    onEnrollmentResult?.(null)
    guideStageRef.current = 'searching'
    setGuideStage('searching')
    stableDetectionRef.current = 0
    stableAlignedRef.current = 0
    isCapturingRef.current = false
    if (lockingTimerRef.current) {
      clearTimeout(lockingTimerRef.current)
      lockingTimerRef.current = null
    }
  }, [])

  // ═══════════════════════════════════════════════════
  // COMPUTED VALUES FOR GUIDE RENDERING
  // ═══════════════════════════════════════════════════
  const pathClass = guideStage === 'locking'
    ? 'guide-lock-pulse'
    : guideStage === 'searching'
      ? 'guide-breathe'
      : ''

  // CSS animations override inline filter, so only set inline filter
  // when no animation class is applied
  const pathFilter = (guideStage === 'locking' || guideStage === 'searching')
    ? undefined
    : guideConfig.glow

  return (
    <div className="muzzle-enrollment-app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-icon">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect width="28" height="28" rx="8" fill="#0F766E"/>
                <ellipse cx="14" cy="15" rx="7" ry="5.5" fill="white" opacity="0.15"/>
                <circle cx="11" cy="13" r="2" fill="white" opacity="0.9"/>
                <circle cx="17" cy="13" r="2" fill="white" opacity="0.9"/>
                <circle cx="11" cy="13" r="0.8" fill="#0F766E"/>
                <circle cx="17" cy="13" r="0.8" fill="#0F766E"/>
                <path d="M11 16.5 Q14 18 17 16.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
                <path d="M8 9 L6 6M20 9 L22 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
              </svg>
            </div>
            <div>
              <h1 className="brand-name">MooCareX</h1>
              <p className="brand-tag">AI-Powered Cattle Biometric Enrollment</p>
            </div>
          </div>
          <p className="brand-steps">Capture&nbsp;•&nbsp;Validate&nbsp;•&nbsp;Enroll</p>
        </div>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileCapture}
      />

      {/* ── Main ── */}
      <main className="main">

        {/* Camera + capture */}
        {showCamera && (
          <section className="scanner-section fade-in">
            <div className="camera-wrapper">
              {cameraError ? (
                <div className="cam-error">
                  <span style={{ fontSize: "2rem" }}>📷</span>
                  <p style={{ fontWeight: 600, margin: "8px 0 4px" }}>Camera Access Failed</p>
                  <p style={{ fontSize: "12px", color: "var(--text-3)", marginBottom: "16px" }}>
                    Please grant camera permissions, or use a browser that supports WebRTC.
                  </p>
                  <button type="button" 
                    className="fb-btn" 
                    onClick={() => fileInputRef.current?.click()}
                    style={{ background: "var(--primary)", color: "white", borderColor: "var(--primary)", padding: "8px 16px" }}
                  >
                    Upload Photo Manually
                  </button>
                </div>
              ) : stream ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`camera-video ${isMirrored ? 'mirrored' : ''}`}
                  />

                  {/* ── Muzzle cutout overlay ── */}
                  <div className="muzzle-overlay-container">
                    <svg
                      viewBox="0 0 400 300"
                      className="muzzle-overlay-svg"
                      preserveAspectRatio="xMidYMid slice"
                    >
                      <defs>
                        <mask id="muzzle-mask">
                          <rect x="0" y="0" width="100%" height="100%" fill="white" />
                          <path
                            d="M 150 110 Q 200 95 250 110 T 290 155 Q 300 195 260 215 T 200 225 T 140 215 Q 100 195 110 155 Z"
                            fill="black"
                          />
                        </mask>
                      </defs>

                      {/* Background dim — fades in on detection (portrait mode) */}
                      <rect
                        x="0" y="0" width="100%" height="100%"
                        fill="black"
                        mask="url(#muzzle-mask)"
                        opacity={guideConfig.dimOpacity}
                        style={{ transition: 'opacity 0.5s ease' }}
                      />

                      {/* Guide outline — color + animation driven by stage */}
                      <path
                        d="M 150 110 Q 200 95 250 110 T 290 155 Q 300 195 260 215 T 200 225 T 140 215 Q 100 195 110 155 Z"
                        fill="none"
                        stroke={guideConfig.stroke}
                        strokeWidth={guideStage === 'searching' ? 3 : 3.5}
                        strokeDasharray={guideStage === 'searching' ? '6 4' : 'none'}
                        className={pathClass}
                        style={{
                          filter: pathFilter,
                          transition: 'stroke 0.4s ease, filter 0.4s ease, stroke-width 0.3s ease',
                          transformOrigin: '200px 160px',
                        }}
                      />
                    </svg>

                    {/* Sweeping scan line — only during searching */}
                    {guideStage === 'searching' && <div className="scan-line" />}
                  </div>

                  {/* ── Status pill inside camera ── */}
                  <div className={`camera-status stage-${guideStage}`}>
                    {state === 'processing' ? (
                      <Spinner size={14} color="white" />
                    ) : guideStage === 'locking' ? (
                      <span className="stage-dot stage-dot-pulse" />
                    ) : (
                      <span className="stage-dot" />
                    )}
                    <span>{state === 'processing' ? 'Processing…' : guideConfig.text}</span>
                  </div>

                  {/* ── White flash overlay ── */}
                  {showFlash && <div className="capture-flash" />}

                  {/* ── Processing overlay ── */}
                  {state === 'processing' && !showFlash && (
                    <div className="processing-overlay">
                      <Spinner size={36} color="white" />
                      <span>Analyzing muzzle…</span>
                    </div>
                  )}
                </>
              ) : (
                <div
                  style={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "12px",
                    color: "var(--text-3)"
                  }}
                >
                  <Spinner size={32} />
                  <span>Starting camera feed...</span>
                </div>
              )}
            </div>
            
            {/* ── Status hint below camera ── */}
            {state === 'camera' && (
              <div className={`ready-hint hint-${guideStage}`}>
                <span className={`dot-pulse dot-${guideStage}`} />
                <span>{guideConfig.text}</span>
              </div>
            )}

            {/* ── Buttons ── */}
            {state === 'camera' && (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <button type="button"
                  className="btn-capture"
                  onClick={() => performCaptureRef.current?.()}
                  disabled={!stream}
                >
                  📸 Capture Now
                </button>
                
                {!cameraError && (
                  <button type="button"
                    className="fb-btn"
                    onClick={() => fileInputRef.current?.click()}
                    style={{ padding: "10px", fontSize: "13.5px" }}
                  >
                    📂 Select Image from Gallery
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Result area */}
        {state === 'success' && result && (
          <ResultSuccess data={result} onRescan={rescan} />
        )}
        {state === 'rejected' && result && (
          <ResultRejected data={result} onRescan={rescan} />
        )}
        {state === 'no_detection' && (
          <ResultNoDetection onRescan={rescan} />
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="footer">
        <span>MooCareX</span>
        <span className="footer-dot">·</span>
        <span>Cattle Biometric Platform</span>
      </footer>
    </div>
  )
}
