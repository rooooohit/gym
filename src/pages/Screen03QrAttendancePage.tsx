import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  ScanLine,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import {
  buildQrPayload,
  deriveMembershipStatus,
  formatDateDisplay,
  formatTimeDisplay,
  toLocalDateString,
} from '../utils/gymLogic';

export function Screen03QrAttendancePage() {
  const { session } = useAuth();
  const { dashboardData, refreshDashboard } = useGymData();

  const members = dashboardData?.members || [];
  const attendance = dashboardData?.attendance || [];
  const settings = dashboardData?.gymSettings;

  const isMemberRole = session?.user.role === 'member';
  const isOwner = session?.user.role === 'owner';

  const currentMember = useMemo(() => {
    if (isMemberRole) {
      return members.find((m) => m.id === session?.memberProfileId) || members[0];
    }
    return members[0];
  }, [isMemberRole, members, session]);

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  useEffect(() => {
    if (currentMember && !selectedMemberId) {
      setSelectedMemberId(currentMember.id);
    }
  }, [currentMember, selectedMemberId]);

  const activePassMember = isMemberRole
    ? currentMember
    : members.find((m) => m.id === selectedMemberId) || currentMember;

  const [manualCodeInput, setManualCodeInput] = useState('');
  const [overrideRequested, setOverrideRequested] = useState(false);
  const [scanningCamera, setScanningCamera] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  function stopCamera() {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanningCamera(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function processQrCheckIn(payload: string) {
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await gymService.recordCheckIn({
        qr_payload: payload,
        method: 'qr',
        override_requested: isOwner && overrideRequested,
      });
      setStatusMessage({
        type: 'success',
        text: `Attendance confirmed for ${res.member.full_name} (${res.member.member_code}) at ${formatTimeDisplay(
          res.record.check_in_at,
        )}${res.record.override_used ? ' [Owner Override Applied]' : ''}.`,
      });
      await refreshDashboard();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Check-in failed',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function startCameraScanner() {
    setStatusMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusMessage({
        type: 'error',
        text: 'Camera access is unavailable in this browser context. Upload a QR image or scan using QR Token input below.',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanningCamera(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      scanTimerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          stopCamera();
          processQrCheckIn(code.data);
        }
      }, 300);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: `Unable to access device camera (${err instanceof Error ? err.message : 'Permission denied'}). You can upload a QR PNG or enter Member ID instead.`,
      });
    }
  }

  async function handleQrImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imgData.data, imgData.width, imgData.height);
      if (decoded?.data) {
        processQrCheckIn(decoded.data);
      } else {
        setStatusMessage({ type: 'error', text: 'Could not detect a valid QR code in the uploaded image.' });
      }
    };
    img.src = URL.createObjectURL(file);
    e.target.value = '';
  }

  async function downloadPassPng() {
    if (!activePassMember) return;
    const payload = buildQrPayload(activePassMember.member_code, activePassMember.qr_token);
    const url = await QRCode.toDataURL(payload, { width: 512, margin: 2 });
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePassMember.member_code}-QR.png`;
    a.click();
  }

  const todayStr = toLocalDateString();
  const activeStatus = activePassMember
    ? deriveMembershipStatus(activePassMember.expiry_date, activePassMember.status, todayStr)
    : 'inactive';

  const visibleHistory = useMemo(() => {
    if (!activePassMember) return attendance;
    if (isMemberRole) return attendance.filter((a) => a.member_id === activePassMember.id);
    return attendance.slice(0, 30);
  }, [attendance, activePassMember, isMemberRole]);

  return (
    <AppShell
      screenNumber={3}
      title="QR Attendance & Smart Check-In"
      subtitle={`Duplicate check-in cooldown: ${settings?.attendance_cooldown_minutes ?? 120} minutes • Valid active memberships only`}
    >
      <div className="space-y-6">
        {statusMessage && (
          <div
            className={`rounded-2xl border px-5 py-4 flex items-start gap-3 ${
              statusMessage.type === 'success'
                ? 'bg-[#39FF14]/10 border-[#39FF14]/45 text-[#39FF14]'
                : 'bg-red-500/10 border-red-500/40 text-red-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <p className="text-sm font-medium">{statusMessage.text}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Unique Member QR Pass */}
          <div className="lg:col-span-5 rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#39FF14]" />
                {isMemberRole ? 'My Unique Gym QR Pass' : 'Member QR Pass Preview'}
              </h2>
              {activePassMember && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                    activeStatus === 'active'
                      ? 'bg-[#39FF14]/15 text-[#39FF14]'
                      : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {activeStatus}
                </span>
              )}
            </div>

            {!isMemberRole && members.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Select Member Pass to Display / Scan
                </label>
                <select
                  value={activePassMember?.id || ''}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.member_code}) — {m.status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activePassMember ? (
              <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-5 text-center space-y-4">
                <div className="inline-block bg-white p-4 rounded-2xl shadow-lg">
                  <QRCodeSVG
                    value={buildQrPayload(activePassMember.member_code, activePassMember.qr_token)}
                    size={180}
                  />
                </div>
                <div>
                  <p className="font-display text-xl font-black text-white">{activePassMember.full_name}</p>
                  <p className="font-mono text-xs text-[#39FF14]">{activePassMember.member_code}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-left text-xs border-t border-white/10 pt-4">
                  <div>
                    <span className="text-zinc-500 block">Plan</span>
                    <span className="font-semibold text-white">{activePassMember.plan_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Payment Status</span>
                    <span className="font-semibold text-white uppercase">{activePassMember.payment_status}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Joining Date</span>
                    <span className="font-semibold text-white">{formatDateDisplay(activePassMember.joining_date)}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Expiry Date</span>
                    <span className="font-semibold text-[#39FF14]">{formatDateDisplay(activePassMember.expiry_date)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      processQrCheckIn(
                        buildQrPayload(activePassMember.member_code, activePassMember.qr_token),
                      )
                    }
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#39FF14] py-2.5 px-4 text-xs font-black uppercase text-black cursor-pointer disabled:opacity-50"
                  >
                    <ScanLine className="h-4 w-4" />
                    Check In With This Pass
                  </button>
                  <button
                    type="button"
                    onClick={downloadPassPng}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold text-zinc-200 hover:border-[#39FF14] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> PNG
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-400">No member profile linked.</p>
            )}
          </div>

          {/* Right: Live Camera QR Scanner & Token Verification */}
          <div className="lg:col-span-7 rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Camera className="h-5 w-5 text-[#39FF14]" />
                  Camera QR Scanner &amp; Check-In Gate
                </h2>
                <p className="text-xs text-zinc-400">
                  Scan a member QR code via live device camera, upload a QR image, or enter Member Code / QR token.
                </p>
              </div>

              {scanningCamera ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 rounded-full bg-red-500/20 border border-red-500/40 px-4 py-2 text-xs font-bold text-red-300 cursor-pointer"
                >
                  <CameraOff className="h-4 w-4" /> Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCameraScanner}
                  className="inline-flex items-center gap-2 rounded-full bg-[#39FF14] px-4 py-2 text-xs font-black uppercase text-black cursor-pointer"
                >
                  <Camera className="h-4 w-4" /> Open Camera Scanner
                </button>
              )}
            </div>

            {scanningCamera ? (
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#39FF14]/60 bg-black aspect-video">
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="h-48 w-48 border-2 border-[#39FF14] rounded-2xl shadow-[0_0_30px_rgba(57,255,20,0.4)]" />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#0a0b0f] p-8 text-center space-y-3">
                <ScanLine className="h-10 w-10 text-[#39FF14] mx-auto opacity-80" />
                <p className="text-sm font-medium text-zinc-300">
                  Camera idle. Click <span className="text-[#39FF14]">Open Camera Scanner</span> or upload a QR image to scan.
                </p>
                <label className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#39FF14] cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-[#39FF14]" />
                  Upload QR Pass Image
                  <input type="file" accept="image/*" onChange={handleQrImageUpload} className="hidden" />
                </label>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (manualCodeInput.trim()) processQrCheckIn(manualCodeInput.trim());
              }}
              className="space-y-3 pt-2 border-t border-white/10"
            >
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Verify by Member ID or QR Payload
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={manualCodeInput}
                  onChange={(e) => setManualCodeInput(e.target.value)}
                  placeholder="e.g. IFF-2026-0001 or IRONFORCE:MEMBER:..."
                  className="flex-1 rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || !manualCodeInput.trim()}
                  className="rounded-xl bg-white px-6 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-[#39FF14] transition disabled:opacity-50 cursor-pointer"
                >
                  Verify &amp; Check In
                </button>
              </div>

              {isOwner && (
                <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overrideRequested}
                    onChange={(e) => setOverrideRequested(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Owner Restriction Override (allow expired/inactive membership check-in)
                </label>
              )}
            </form>
          </div>
        </div>

        {/* Attendance History Table */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#39FF14]" />
              {isMemberRole ? 'My Attendance History' : 'Recent Attendance Logs'}
            </h3>
            <span className="text-xs text-zinc-400">{visibleHistory.length} records shown</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Member ID</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-zinc-500">
                      No check-in history found yet.
                    </td>
                  </tr>
                ) : (
                  visibleHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3 text-white font-medium">{formatDateDisplay(row.check_in_date)}</td>
                      <td className="px-5 py-3 text-zinc-300">{formatTimeDisplay(row.check_in_at)}</td>
                      <td className="px-5 py-3 text-white font-semibold">{row.member_name}</td>
                      <td className="px-5 py-3 font-mono text-xs text-[#39FF14]">{row.member_code}</td>
                      <td className="px-5 py-3 uppercase text-xs text-zinc-300">{row.method}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#39FF14]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#39FF14]">
                          {row.membership_status_at_checkin}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-zinc-400">
                        {row.override_used ? 'Owner Override • ' : ''}
                        {row.notes}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
