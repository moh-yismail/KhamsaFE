'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import jsQR from 'jsqr';
import { Camera, ScanLine } from 'lucide-react';
import { Alert, Button, Card, Field, Input } from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { visitPathFromQr } from '@/lib/visit-qr';

function readQr(source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement) {
  const scale = Math.min(1, 960 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Your browser cannot read QR images.');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(image.data, image.width, image.height)?.data ?? null;
}

export default function MemberScanPage() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const [camera, setCamera] = useState(false);
  const [starting, setStarting] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');

  const releaseCamera = useCallback(() => {
    generation.current += 1;
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  useEffect(() => releaseCamera, [releaseCamera]);

  const openQr = (value: string) => {
    const path = visitPathFromQr(value, window.location.origin);
    releaseCamera();
    setCamera(false);
    router.push(path);
  };

  const startCamera = async () => {
    releaseCamera();
    const current = generation.current;
    setError('');
    setStarting(true);
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera scanning needs HTTPS or localhost. You can upload a QR image or paste its link below.');
      }
      const captured = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (current !== generation.current) {
        captured.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = captured;
      const preview = video.current;
      if (!preview) throw new Error('The camera preview is unavailable. Please try again.');
      preview.srcObject = captured;
      await preview.play();
      if (current !== generation.current) return;
      setStarting(false);
      setCamera(true);
      const canvas = document.createElement('canvas');
      const scan = () => {
        if (current !== generation.current) return;
        try {
          if (preview.readyState >= 2 && preview.videoWidth && preview.videoHeight) {
            const value = readQr(preview, preview.videoWidth, preview.videoHeight, canvas);
            if (value !== null) {
              openQr(value);
              return;
            }
          }
          timer.current = setTimeout(scan, 200);
        } catch (err) {
          releaseCamera();
          setCamera(false);
          setError(errorMessage(err));
        }
      };
      scan();
    } catch (err) {
      if (current !== generation.current) return;
      releaseCamera();
      setStarting(false);
      setCamera(false);
      setError(
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access, upload the QR image, or paste its link.'
          : errorMessage(err),
      );
    }
  };

  const readImage = async (file: File) => {
    releaseCamera();
    const current = generation.current;
    setCamera(false);
    setReading(true);
    setError('');
    let url: string | null = null;
    try {
      if (!file.type.startsWith('image/')) throw new Error('Choose an image containing the provider QR.');
      if (file.size > 10 * 1024 * 1024) throw new Error('Choose a QR image smaller than 10 MB.');
      const imageUrl = URL.createObjectURL(file);
      url = imageUrl;
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('This image could not be opened. Try a PNG or JPEG.'));
        image.src = imageUrl;
      });
      if (current !== generation.current) return;
      const value = readQr(image, image.naturalWidth, image.naturalHeight, document.createElement('canvas'));
      if (value === null) throw new Error('No QR was found. Choose a clear image of the provider QR.');
      openQr(value);
    } catch (err) {
      if (current === generation.current) setError(errorMessage(err));
    } finally {
      if (url) URL.revokeObjectURL(url);
      setReading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl text-ink">Scan provider QR</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Scan the business&apos;s current loyalty QR to collect one visit per day, using Saudi time. Your visit prize
          unlocks automatically when you reach the target.
        </p>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <Card>
        <h2 className="font-display text-xl text-ink">Use your camera</h2>
        <p className="mt-1 text-sm text-ink-muted">Allow camera access and point it at the provider QR.</p>
        <div className="relative mt-4 overflow-hidden rounded-xl bg-ink">
          <video
            ref={video}
            autoPlay
            muted
            playsInline
            aria-label="QR camera preview"
            className="aspect-video w-full object-cover"
          />
          {!camera && !starting && (
            <div className="absolute inset-0 flex items-center justify-center text-cream/60">
              <Camera className="h-12 w-12" />
            </div>
          )}
        </div>
        <div className="mt-4 flex gap-3">
          {camera || starting ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                releaseCamera();
                setCamera(false);
                setStarting(false);
              }}
            >
              Stop camera
            </Button>
          ) : (
            <Button type="button" disabled={reading} onClick={() => void startCamera()}>
              <ScanLine className="h-4 w-4" /> Start camera
            </Button>
          )}
          {starting && <p className="self-center text-sm text-ink-muted">Opening camera...</p>}
          {camera && <p className="self-center text-sm text-ink-muted">Looking for a QR...</p>}
        </div>
      </Card>
      <Card className="space-y-4">
        <h2 className="font-display text-xl text-ink">No camera? Use an image or link</h2>
        <Field
          label="Provider QR image"
          hint="Upload the PNG downloaded by the provider, or a clear photo of their QR."
        >
          <Input
            type="file"
            accept="image/*"
            disabled={reading || starting}
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void readImage(file);
            }}
          />
        </Field>
        {reading && <p className="text-sm text-ink-muted">Reading QR image...</p>}
        <form
          className="space-y-3"
          onSubmit={event => {
            event.preventDefault();
            setError('');
            try {
              openQr(link);
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <Field label="Provider QR link">
            <Input
              value={link}
              onChange={event => setLink(event.target.value)}
              placeholder="Paste the provider QR link"
              required
              disabled={reading || starting}
            />
          </Field>
          <Button type="submit" disabled={reading || starting}>
            Record my visit
          </Button>
        </form>
      </Card>
    </div>
  );
}
