import { useEffect, useRef, useState } from 'react';

/**
 * Loads a 3D scene only when it is about to be seen. Until then, and wherever
 * WebGL is unavailable, `children` stands in for it.
 */
export default function Scene({ load, onReady, options, paused = false, children }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    let scene;
    let cancelled = false;

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      load()
        .then((mount) => {
          if (cancelled) return;
          scene = mount(canvas, options ?? {});
          onReady?.(scene);
          setReady(true);
        })
        .catch(() => setFailed(true)); // no WebGL: the stand-in stays, but stops looking busy
    }, { rootMargin: '300px' });
    io.observe(canvas);

    return () => {
      cancelled = true;
      io.disconnect();
      scene?.dispose();
      onReady?.(null);
    };
    // Scenes mount once; their options are read at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scene" data-ready={ready} data-failed={failed} data-paused={paused}>
      <div className="scene-standin" aria-hidden="true">{children}</div>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
