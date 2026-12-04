import { useEffect, useRef } from 'react';

type Props = {
  /** Warna garis dalam format RGB tanpa alpha (default abu-hangat agar jelas di background terang). */
  strokeRgb?: string;
  /** Jarak horizontal antar garis dalam piksel. */
  lineSpacing?: number;
};

/**
 * Latar belakang garis vertikal bergelombang interaktif (transparan, tanpa warna background).
 * Garis bergerak lembut seperti riak dan melengkung halus mengikuti posisi kursor.
 * Menghormati `prefers-reduced-motion`.
 */
export function FlowingLinesBg({ strokeRgb = '168, 130, 102', lineSpacing = 26 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    let width = 0;
    let height = 0;
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const draw = (now: number) => {
      const t = now * 0.00055;
      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * 0.09;
        pointer.y += (pointer.ty - pointer.y) * 0.09;
      } else {
        pointer.x += (-9999 - pointer.x) * 0.04;
        pointer.y += (-9999 - pointer.y) * 0.04;
      }

      ctx.clearRect(0, 0, width, height);

      // Gradasi vertikal seperti referensi: sangat samar di atas, semakin jelas ke bawah
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `rgba(${strokeRgb}, 0.04)`);
      grad.addColorStop(0.45, `rgba(${strokeRgb}, 0.16)`);
      grad.addColorStop(1, `rgba(${strokeRgb}, 0.34)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';

      const cols = Math.ceil(width / lineSpacing) + 4;
      const startX = -lineSpacing * 2;
      const stepY = 18;
      const rows = Math.ceil(height / stepY) + 1;
      const influenceRadius = 240;

      for (let c = 0; c < cols; c++) {
        const baseX = startX + c * lineSpacing;
        ctx.beginPath();

        for (let r = 0; r <= rows; r++) {
          const y = r * stepY;
          const yn = y / Math.max(height, 1);

          // Kombinasi gelombang organik + efek spiral/twist lembut
          const wave1 = Math.sin(yn * 4.2 + c * 0.16 + t) * 28;
          const wave2 = Math.cos(yn * 2.1 - c * 0.11 + t * 0.75) * 18;
          const spiral = Math.sin(yn * 6.0 + Math.cos(c * 0.14 + t * 0.6) * 2.2) * (12 * yn);
          let x = baseX + (wave1 + wave2 + spiral) * (0.28 + 0.85 * yn);

          // Reaksi interaktif terhadap kursor
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius) {
              const force = Math.pow(1 - dist / influenceRadius, 2);
              const dir = dx >= 0 ? 1 : -1;
              x += dir * force * 42 * Math.cos((dy / influenceRadius) * Math.PI * 0.5);
            }
          }

          if (r === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [lineSpacing, strokeRgb]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
