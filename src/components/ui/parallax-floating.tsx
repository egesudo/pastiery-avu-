import React, {
  createContext,
  useContext,
  useRef,
  useCallback,
  useEffect,
  useState,
  useMemo,
} from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  type MotionValue,
} from 'motion/react';

interface FloatingContextValue {
  smoothPointerX: MotionValue<number>;
  smoothPointerY: MotionValue<number>;
  scrollYProgress: MotionValue<number>;
  sensitivity: number;
  disabled: boolean;
  isMobileScrollEnabled: boolean;
}

const FloatingContext = createContext<FloatingContextValue | null>(null);

export interface FloatingProps {
  children: React.ReactNode;
  className?: string;
  sensitivity?: number;
  disabled?: boolean;
  scrollParallaxMobile?: boolean;
  springConfig?: {
    stiffness?: number;
    damping?: number;
    mass?: number;
  };
}

/**
 * İmleç ve dokunmatik işaretçiyi bölüm merkezine göre (-1..1) normalize ederek
 * altındaki FloatingElement katmanlarına yay yumuşatmalı paralaks sağlar.
 */
export const Floating: React.FC<FloatingProps> = ({
  children,
  className = '',
  sensitivity = -0.6,
  disabled = false,
  scrollParallaxMobile = true,
  springConfig = { stiffness: 60, damping: 18, mass: 0.6 },
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothPointerX = useSpring(pointerX, springConfig);
  const smoothPointerY = useSpring(pointerY, springConfig);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (disabled) {
      pointerX.set(0);
      pointerY.set(0);
    }
  }, [disabled, pointerX, pointerY]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerX.set(Math.max(-1, Math.min(1, nx)));
      pointerY.set(Math.max(-1, Math.min(1, ny)));
    },
    [disabled, pointerX, pointerY]
  );

  const handlePointerReset = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  const isMobileScrollEnabled = scrollParallaxMobile && isMobileViewport;

  const contextValue = useMemo<FloatingContextValue>(
    () => ({
      smoothPointerX,
      smoothPointerY,
      scrollYProgress,
      sensitivity,
      disabled,
      isMobileScrollEnabled,
    }),
    [
      smoothPointerX,
      smoothPointerY,
      scrollYProgress,
      sensitivity,
      disabled,
      isMobileScrollEnabled,
    ]
  );

  return (
    <FloatingContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerReset}
        onPointerCancel={handlePointerReset}
        style={{ touchAction: 'pan-y' }}
        className={className}
      >
        {children}
      </div>
    </FloatingContext.Provider>
  );
};

export interface FloatingElementProps {
  children: React.ReactNode;
  depth?: number;
  className?: string;
  style?: React.CSSProperties;
}

const PARALLAX_STEP_PX = 15.5;

/**
 * Katman 1: İmleç paralaksı (pointer * sensitivity * depth) ve mobilde yumuşak
 * kaydırma (depth * 6px) yer değiştirmesi uygular.
 */
export const FloatingElement: React.FC<FloatingElementProps> = ({
  children,
  depth = 1,
  className = '',
  style,
}) => {
  const ctx = useContext(FloatingContext);

  const fallbackX = useMotionValue(0);
  const fallbackY = useMotionValue(0);
  const fallbackScroll = useMotionValue(0);

  const smoothPointerX = ctx?.smoothPointerX ?? fallbackX;
  const smoothPointerY = ctx?.smoothPointerY ?? fallbackY;
  const scrollYProgress = ctx?.scrollYProgress ?? fallbackScroll;
  const sensitivity = ctx?.sensitivity ?? -0.6;
  const disabled = ctx?.disabled ?? true;
  const isMobileScrollEnabled = ctx?.isMobileScrollEnabled ?? false;

  const x = useTransform(smoothPointerX, (px) =>
    disabled ? 0 : px * sensitivity * depth * PARALLAX_STEP_PX
  );

  const y = useTransform([smoothPointerY, scrollYProgress], ([py, progress]) => {
    if (disabled) return 0;
    const pointerOffset =
      Number(py) * sensitivity * depth * PARALLAX_STEP_PX;
    const scrollOffset = isMobileScrollEnabled
      ? Number(progress) * depth * 6
      : 0;
    return pointerOffset + scrollOffset;
  });

  return (
    <motion.div
      style={{
        ...style,
        x,
        y,
        willChange: disabled ? undefined : 'transform',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
