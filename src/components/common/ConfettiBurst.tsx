import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Corner confetti burst — a port of the web `CornerConfettiBurst`:
 * 42 pieces fire from each bottom corner, arc up with drag + gravity,
 * wobble, spin and flip, then fade out (~2.8s).
 *
 * The web steps the physics per frame; with exponential drag that has an
 * exact closed form, so here every piece is a pure function of elapsed
 * time and runs entirely on the UI thread.
 */

const COLORS = [
  '#e74c3c',
  '#3498db',
  '#2ecc71',
  '#f1c40f',
  '#9b59b6',
  '#e91e63',
  '#00bcd4',
  '#ff9800',
  '#1abc9c',
  '#e67e22',
];
const MUTED_COLORS = ['#95a5a6', '#7f8c8d', '#636e72', '#b2bec3'];

const PIECES_PER_CORNER = 42;
const DURATION_MS = 2800;
/** Air drag (web: v *= e^(-3.2·dt)). */
const DRAG = 3.2;
/** Gravity in px/s². */
const GRAVITY = 1400;
/** Sideways wobble amplitude in px/s. */
const WOBBLE = 40;

type Shape = 0 | 1 | 2; // 0 square, 1 strip, 2 dot

type Piece = {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  shape: Shape;
  rotation: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  life: number;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function makePieces(width: number, height: number, muted: boolean): Piece[] {
  const pieces: Piece[] = [];
  const speedBase = Math.max(height, 480);
  for (const side of ['left', 'right'] as const) {
    for (let i = 0; i < PIECES_PER_CORNER; i++) {
      const angle =
        ((side === 'left' ? rand(35, 82) : rand(98, 145)) * Math.PI) / 180;
      const speed = speedBase * rand(2.6, 4.2);
      const r = Math.random();
      pieces.push({
        x0: side === 'left' ? rand(0, 40) : rand(width - 40, width),
        y0: height + 8,
        vx: Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        w: rand(6, 11),
        h: rand(8, 14),
        color: pick(muted ? MUTED_COLORS : COLORS),
        shape: r < 0.55 ? 0 : r < 0.85 ? 1 : 2,
        rotation: rand(0, 2 * Math.PI),
        spin: rand(-8, 8),
        tilt: rand(0, 2 * Math.PI),
        tiltSpeed: rand(6, 14),
        wobble: rand(0, 2 * Math.PI),
        wobbleSpeed: rand(3, 7),
        life: rand(1.5, 2.3),
      });
    }
  }
  return pieces;
}

function ConfettiPiece({
  piece,
  time,
}: {
  piece: Piece;
  time: SharedValue<number>;
}) {
  // Box size per shape (strip = thin bar, dot = circle).
  const boxW =
    piece.shape === 1
      ? piece.w * 0.36
      : piece.shape === 2
      ? piece.w * 0.9
      : piece.w;
  const boxH =
    piece.shape === 1
      ? piece.h * 1.2
      : piece.shape === 2
      ? piece.w * 0.9
      : piece.h;

  const radiusPx = piece.shape === 2 ? boxW / 2 : 1;

  const style = useAnimatedStyle(() => {
    const t = time.value;
    const p = piece;
    if (t >= p.life) {
      return { opacity: 0 };
    }
    const decay = Math.exp(-DRAG * t);
    const terminal = GRAVITY / DRAG;
    const x =
      p.x0 +
      (p.vx * (1 - decay)) / DRAG -
      (WOBBLE / p.wobbleSpeed) *
        (Math.cos(p.wobble + p.wobbleSpeed * t) - Math.cos(p.wobble));
    const y = p.y0 + terminal * t + ((p.vy - terminal) * (1 - decay)) / DRAG;
    const fadeStart = 0.65 * p.life;
    const opacity =
      t < fadeStart ? 1 : Math.max(0, 1 - (t - fadeStart) / (0.35 * p.life));
    return {
      opacity,
      transform: [
        { translateX: x - boxW / 2 },
        { translateY: y - boxH / 2 },
        { rotate: `${p.rotation + p.spin * t}rad` },
        // 3D-ish flip, like the web's tilt.
        { scaleY: Math.cos(p.tilt + p.tiltSpeed * t) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: boxW,
          height: boxH,
          backgroundColor: piece.color,
          borderRadius: radiusPx,
        },
        style,
      ]}
    />
  );
}

function Burst({ muted, onDone }: { muted: boolean; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  // Pieces are fixed for the life of this burst.
  const [pieces] = useState(() => makePieces(width, height, muted));
  const time = useSharedValue(0);

  useEffect(() => {
    time.value = withTiming(
      DURATION_MS / 1000,
      {
        duration: DURATION_MS,
        easing: Easing.linear,
        // The provider already skips bursts when Reduce Motion is on.
        reduceMotion: ReduceMotion.Never,
      },
      finished => {
        if (finished) {
          scheduleOnRN(onDone);
        }
      },
    );
  }, [time, onDone]);

  return (
    <>
      {pieces.map((piece, i) => (
        <ConfettiPiece key={i} piece={piece} time={time} />
      ))}
    </>
  );
}

type BurstOptions = { muted?: boolean };
type BurstState = { id: number; muted: boolean };

let fireRef: ((options?: BurstOptions) => void) | null = null;

/** Fire a corner confetti burst (e.g. on a correct answer). */
export function fireConfetti(options?: BurstOptions) {
  fireRef?.(options);
}

/**
 * Full-screen, touch-through layer for confetti bursts. Mount once near
 * the app root. Bursts can overlap; each removes itself when done.
 * Nothing is shown when Reduce Motion is on (same as the web).
 */
export function ConfettiProvider({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const [bursts, setBursts] = useState<BurstState[]>([]);
  const nextId = useRef(0);

  const fire = useCallback(
    (options?: BurstOptions) => {
      if (reduceMotion) {
        return;
      }
      nextId.current += 1;
      const id = nextId.current;
      // Cap overlapping bursts so rapid taps can't pile up hundreds of views.
      setBursts(prev => [...prev.slice(-1), { id, muted: !!options?.muted }]);
    },
    [reduceMotion],
  );

  useEffect(() => {
    fireRef = fire;
    return () => {
      fireRef = null;
    };
  }, [fire]);

  const remove = useMemo(() => {
    const cache = new Map<number, () => void>();
    return (id: number) => {
      let fn = cache.get(id);
      if (!fn) {
        fn = () => {
          cache.delete(id);
          setBursts(prev => prev.filter(b => b.id !== id));
        };
        cache.set(id, fn);
      }
      return fn;
    };
  }, []);

  return (
    <>
      {children}
      {bursts.length ? (
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {bursts.map(b => (
            <Burst key={b.id} muted={b.muted} onDone={remove(b.id)} />
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', left: 0, top: 0 },
});
