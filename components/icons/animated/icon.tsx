'use client';

/**
 * Animated icon base, ported from Animate UI (MIT, github.com/imskyleen/animate-ui,
 * packages/react/src/icons + primitives/slot + utils/use-is-in-view + utils/motion).
 *
 * Changes from upstream:
 *  - imports `framer-motion` instead of `motion/react` (same API in v12)
 *  - Slot / useIsInView / reduced-motion helpers are inlined (no extra files or deps)
 *  - lucide-compatible defaults: size 24 (accepts number | string), `strokeWidth`,
 *    `absoluteStrokeWidth`, `aria-hidden` true unless the icon is labelled
 *  - `cn` comes from "@/lib/core/utils"
 *  - prefers-reduced-motion: icons render their static (initial) frame and never animate
 */

import * as React from 'react';
import {
  motion,
  isMotionComponent,
  useAnimation,
  useInView,
  MotionConfig,
  MotionConfigContext,
  type SVGMotionProps,
  type UseInViewOptions,
  type LegacyAnimationControls,
  type Variants,
  type HTMLMotionProps,
} from 'framer-motion';

import { cn } from '@/lib/core/utils';

/* -------------------------------------------------------------------------- */
/*                                    Slot                                    */
/* -------------------------------------------------------------------------- */

type AnyProps = Record<string, unknown>;

type DOMMotionProps<T extends HTMLElement = HTMLElement> = Omit<
  HTMLMotionProps<keyof HTMLElementTagNameMap>,
  'ref'
> & { ref?: React.Ref<T> };

type WithAsChild<Base extends object> =
  | (Base & { asChild: true; children: React.ReactElement })
  | (Base & { asChild?: false | undefined });

type SlotProps<T extends HTMLElement = HTMLElement> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children?: any;
} & DOMMotionProps<T>;

function mergeRefs<T>(
  ...refs: (React.Ref<T> | undefined)[]
): React.RefCallback<T> {
  return (node) => {
    refs.forEach((ref) => {
      if (!ref) return;
      if (typeof ref === 'function') {
        ref(node);
      } else {
        (ref as React.RefObject<T | null>).current = node;
      }
    });
  };
}

function mergeProps<T extends HTMLElement>(
  childProps: AnyProps,
  slotProps: DOMMotionProps<T>,
): AnyProps {
  const merged: AnyProps = { ...childProps, ...slotProps };

  for (const key in slotProps) {
    const slotHandler = slotProps[key as keyof typeof slotProps];
    const childHandler = childProps[key];
    if (
      /^on[A-Z]/.test(key) &&
      typeof slotHandler === 'function' &&
      typeof childHandler === 'function'
    ) {
      merged[key] = (...args: unknown[]) => {
        (childHandler as (...a: unknown[]) => void)(...args);
        (slotHandler as (...a: unknown[]) => void)(...args);
      };
    }
  }

  if (childProps.className || slotProps.className) {
    merged.className = [childProps.className, slotProps.className]
      .filter(Boolean)
      .join(' ');
  }

  if (childProps.style || slotProps.style) {
    merged.style = {
      ...(childProps.style as React.CSSProperties),
      ...(slotProps.style as React.CSSProperties),
    };
  }

  return merged;
}

function Slot<T extends HTMLElement = HTMLElement>({
  children,
  ref,
  ...props
}: SlotProps<T>) {
  const child = React.isValidElement(children) ? children : null;
  const type = child?.type;
  const isAlreadyMotion =
    typeof type === 'object' && type !== null && isMotionComponent(type);

  const Base = React.useMemo(
    () =>
      type === undefined
        ? null
        : isAlreadyMotion
          ? (type as React.ElementType)
          : motion.create(type as React.ElementType),
    [isAlreadyMotion, type],
  );

  if (!child || !Base) return null;

  const { ref: childRef, ...childProps } = child.props as AnyProps;

  const mergedProps = mergeProps(childProps, props);

  return (
    <Base {...mergedProps} ref={mergeRefs(childRef as React.Ref<T>, ref)} />
  );
}

/* -------------------------------------------------------------------------- */
/*                                 useIsInView                                */
/* -------------------------------------------------------------------------- */

interface UseIsInViewOptions {
  inView?: boolean;
  inViewOnce?: boolean;
  inViewMargin?: UseInViewOptions['margin'];
}

function useIsInView<T extends HTMLElement = HTMLElement>(
  ref: React.Ref<T> | undefined,
  options: UseIsInViewOptions = {},
) {
  const { inView, inViewOnce = false, inViewMargin = '0px' } = options;
  const localRef = React.useRef<T>(null);
  React.useImperativeHandle(ref, () => localRef.current as T);
  const inViewResult = useInView(localRef, {
    once: inViewOnce,
    margin: inViewMargin,
  });
  const isInView = !inView || inViewResult;
  return { ref: localRef, isInView };
}

/* -------------------------------------------------------------------------- */
/*                         Reduced motion + tempo tokens                      */
/* -------------------------------------------------------------------------- */

/** Global speed multiplier for every icon below it (2 = twice as slow). */
const IconTempoContext = React.createContext<number>(1);

type ReducedMotion = 'user' | 'never' | 'always';

const ReducedMotionContext = React.createContext<ReducedMotion>('user');

function useReducedMotionSetting(): ReducedMotion {
  const own = React.use(ReducedMotionContext);
  const { reducedMotion } = React.use(MotionConfigContext);
  return reducedMotion === 'always' ? 'always' : own;
}

function ReducedMotionConfig({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotionSetting();
  return <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(onChange: () => void) {
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

function useShouldReduceMotion() {
  const reducedMotion = useReducedMotionSetting();
  const prefersReduced = React.useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );

  if (reducedMotion === 'never') return false;
  return reducedMotion === 'always' || prefersReduced;
}

/* -------------------------------------------------------------------------- */
/*                                 AnimateIcon                                */
/* -------------------------------------------------------------------------- */

const settleVelocity = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

const staticAnimations = {
  path: {
    initial: { pathLength: 1 },
    animate: {
      pathLength: [0.05, 1],
      transition: {
        duration: 0.8,
        ease: 'easeInOut',
      },
    },
  } as Variants,
  'path-loop': {
    initial: { pathLength: 1 },
    animate: {
      pathLength: [1, 0.05, 1],
      transition: {
        duration: 1.6,
        ease: 'easeInOut',
      },
    },
  } as Variants,
} as const;

type StaticAnimations = keyof typeof staticAnimations;
type TriggerProp<T = string> = boolean | StaticAnimations | T;
type Trigger = TriggerProp<string>;

type AnimateIconContextValue = {
  controls: LegacyAnimationControls | undefined;
  animation: StaticAnimations | string;
  loop: boolean;
  loopDelay: number;
  active: boolean;
  animate?: Trigger;
  initialOnAnimateEnd?: boolean;
  completeOnStop?: boolean;
  persistOnAnimateEnd?: boolean;
  delay?: number;
  speed?: number;
  startsAnimated?: boolean;
};

type DefaultIconProps<T = string> = {
  /** Controlled trigger: true / an animation name plays it, false stops it. */
  animate?: TriggerProp<T>;
  animateOnHover?: TriggerProp<T>;
  animateOnTap?: TriggerProp<T>;
  animateOnView?: TriggerProp<T>;
  animateOnViewMargin?: UseInViewOptions['margin'];
  animateOnViewOnce?: boolean;
  /** Which animation variant to play ('default', 'default-loop', 'path', ...). */
  animation?: T | StaticAnimations;
  loop?: boolean;
  /** ms to wait between loop iterations. */
  loopDelay?: number;
  initialOnAnimateEnd?: boolean;
  completeOnStop?: boolean;
  persistOnAnimateEnd?: boolean;
  /** ms to wait before starting. */
  delay?: number;
  /** Playback speed multiplier (2 = twice as fast). */
  speed?: number;
};

type AnimateIconProps<T = string> = WithAsChild<
  HTMLMotionProps<'span'> &
    DefaultIconProps<T> & {
      children: React.ReactNode;
      asChild?: boolean;
    }
>;

type IconProps<T> = DefaultIconProps<T> &
  Omit<SVGMotionProps<SVGSVGElement>, 'animate'> & {
    /** Width & height. Defaults to 24 like lucide-react. */
    size?: number | string;
    /** lucide-react compat: keep the visual stroke width constant across sizes. */
    absoluteStrokeWidth?: boolean;
  };

type IconWrapperProps<T> = IconProps<T> & {
  icon: React.ComponentType<IconProps<T>>;
};

const AnimateIconContext = React.createContext<AnimateIconContextValue | null>(
  null,
);

function useAnimateIconContext() {
  const context = React.use(AnimateIconContext);
  if (!context)
    return {
      controls: undefined,
      animation: 'default',
      loop: undefined,
      loopDelay: undefined,
      active: undefined,
      animate: undefined,
      initialOnAnimateEnd: undefined,
      completeOnStop: undefined,
      persistOnAnimateEnd: undefined,
      delay: undefined,
      speed: undefined,
      startsAnimated: undefined,
    };
  return context;
}

/**
 * Wrap any element (a button, nav link, card...) so hovering / tapping / scrolling
 * it into view animates every animated icon inside it.
 *
 *   <AnimateIcon animateOnHover>
 *     <button><Bell /> Notifications</button>
 *   </AnimateIcon>
 *
 * Without `asChild` it renders a <span>; with `asChild` it merges onto its single child.
 */
function AnimateIcon(props: AnimateIconProps) {
  return (
    <ReducedMotionConfig>
      <AnimateIconRoot {...props} />
    </ReducedMotionConfig>
  );
}

function AnimateIconRoot({
  asChild = false,
  animate = false,
  animateOnHover = false,
  animateOnTap = false,
  animateOnView = false,
  animateOnViewMargin = '0px',
  animateOnViewOnce = true,
  animation = 'default',
  loop = false,
  loopDelay = 0,
  initialOnAnimateEnd = false,
  completeOnStop = false,
  persistOnAnimateEnd = false,
  delay = 0,
  speed,
  initial,
  children,
  ref,
  onMouseEnter,
  onMouseLeave,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  ...props
}: AnimateIconProps) {
  const controls = useAnimation();
  const reduceMotion = useShouldReduceMotion();

  const [localAnimate, setLocalAnimate] = React.useState<boolean>(() => {
    if (animate === undefined || animate === false) return false;
    return delay <= 0;
  });
  const [currentAnimation, setCurrentAnimation] = React.useState<
    string | StaticAnimations
  >(typeof animate === 'string' ? animate : animation);
  const [status, setStatus] = React.useState<'initial' | 'animate'>('initial');

  const playing = localAnimate && !reduceMotion;
  const [startsAnimated, setStartsAnimated] = React.useState(
    () => initial === false && playing,
  );

  const delayRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const loopDelayRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAnimateInProgressRef = React.useRef<boolean>(false);
  const animateEndPromiseRef = React.useRef<Promise<void> | null>(null);
  const resolveAnimateEndRef = React.useRef<(() => void) | null>(null);
  const activeRef = React.useRef<boolean>(playing);

  const runGenRef = React.useRef(0);
  const cancelledRef = React.useRef(false);
  const mountedRef = React.useRef(false);

  const bumpGeneration = React.useCallback(() => {
    runGenRef.current++;
  }, []);

  const startAnimation = React.useCallback(
    (trigger: TriggerProp) => {
      const next = typeof trigger === 'string' ? trigger : animation;
      bumpGeneration();
      if (delayRef.current) {
        clearTimeout(delayRef.current);
        delayRef.current = null;
      }
      setCurrentAnimation(next);
      if (delay > 0) {
        setLocalAnimate(false);
        delayRef.current = setTimeout(() => {
          setLocalAnimate(true);
        }, delay);
      } else {
        setLocalAnimate(true);
      }
    },
    [animation, delay, bumpGeneration],
  );

  const stopAnimation = React.useCallback(() => {
    bumpGeneration();
    if (delayRef.current) {
      clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (loopDelayRef.current) {
      clearTimeout(loopDelayRef.current);
      loopDelayRef.current = null;
    }
    setLocalAnimate(false);
  }, [bumpGeneration]);

  React.useEffect(() => {
    activeRef.current = playing;
  }, [playing]);

  React.useEffect(() => {
    if (animate === undefined) return;
    setCurrentAnimation(typeof animate === 'string' ? animate : animation);
    if (animate) startAnimation(animate as TriggerProp);
    else stopAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate]);

  React.useEffect(() => {
    return () => {
      if (delayRef.current) clearTimeout(delayRef.current);
      if (loopDelayRef.current) clearTimeout(loopDelayRef.current);
    };
  }, []);

  const { ref: inViewRef, isInView } = useIsInView(
    ref as React.Ref<HTMLElement>,
    {
      inView: !!animateOnView,
      inViewOnce: animateOnViewOnce,
      inViewMargin: animateOnViewMargin,
    },
  );

  const onScreen = useInView(inViewRef);
  const onScreenRef = React.useRef(onScreen);
  const resumeRef = React.useRef<(() => void) | null>(null);
  React.useEffect(() => {
    onScreenRef.current = onScreen;
    if (onScreen) {
      resumeRef.current?.();
      resumeRef.current = null;
    }
  }, [onScreen]);

  const startAnim = React.useCallback(
    async (
      anim: 'initial' | 'animate',
      method: 'start' | 'set' | 'jump' = 'start',
    ) => {
      try {
        if (method === 'jump') await controls.start(anim, { duration: 0 });
        else await controls[method](anim);
        setStatus(anim);
      } catch {
        return;
      }
    },
    [controls],
  );

  React.useEffect(() => {
    if (!animateOnView) return;
    if (isInView) startAnimation(animateOnView);
    else stopAnimation();
  }, [isInView, animateOnView, startAnimation, stopAnimation]);

  React.useEffect(() => {
    const gen = ++runGenRef.current;
    cancelledRef.current = false;
    const instant = initial === false && !mountedRef.current;
    mountedRef.current = true;

    async function run() {
      if (cancelledRef.current || gen !== runGenRef.current) {
        await startAnim('initial');
        return;
      }

      if (!playing) {
        if (reduceMotion) {
          await startAnim('initial', 'set');
          return;
        }
        if (
          completeOnStop &&
          isAnimateInProgressRef.current &&
          animateEndPromiseRef.current
        ) {
          try {
            await animateEndPromiseRef.current;
          } catch {}
        }
        if (!persistOnAnimateEnd) {
          if (cancelledRef.current || gen !== runGenRef.current) {
            await startAnim('initial');
            return;
          }
          await startAnim('initial');
        }
        return;
      }

      if (loop) {
        if (cancelledRef.current || gen !== runGenRef.current) {
          await startAnim('initial');
          return;
        }
        await startAnim('initial', 'set');
        await settleVelocity();
      }

      isAnimateInProgressRef.current = true;
      animateEndPromiseRef.current = new Promise<void>((resolve) => {
        resolveAnimateEndRef.current = resolve;
      });

      if (cancelledRef.current || gen !== runGenRef.current) {
        isAnimateInProgressRef.current = false;
        resolveAnimateEndRef.current?.();
        resolveAnimateEndRef.current = null;
        animateEndPromiseRef.current = null;
        await startAnim('initial');
        return;
      }

      await startAnim('animate', instant ? 'jump' : 'start');
      if (instant) setStartsAnimated(false);

      if (cancelledRef.current || gen !== runGenRef.current) {
        isAnimateInProgressRef.current = false;
        resolveAnimateEndRef.current?.();
        resolveAnimateEndRef.current = null;
        animateEndPromiseRef.current = null;
        await startAnim('initial');
        return;
      }

      isAnimateInProgressRef.current = false;
      resolveAnimateEndRef.current?.();
      resolveAnimateEndRef.current = null;
      animateEndPromiseRef.current = null;

      if (initialOnAnimateEnd) {
        if (cancelledRef.current || gen !== runGenRef.current) {
          await startAnim('initial');
          return;
        }
        await startAnim('initial', 'set');
      }

      if (loop) {
        if (loopDelay > 0) {
          await new Promise<void>((resolve) => {
            loopDelayRef.current = setTimeout(() => {
              loopDelayRef.current = null;
              resolve();
            }, loopDelay);
          });

          if (cancelledRef.current || gen !== runGenRef.current) {
            await startAnim('initial');
            return;
          }
          if (!activeRef.current) {
            if (status !== 'initial' && !persistOnAnimateEnd)
              await startAnim('initial');
            return;
          }
        } else {
          if (!activeRef.current) {
            if (status !== 'initial' && !persistOnAnimateEnd)
              await startAnim('initial');
            return;
          }
        }
        if (cancelledRef.current || gen !== runGenRef.current) {
          await startAnim('initial');
          return;
        }
        // Pause looping while the icon is scrolled off-screen.
        const target = inViewRef.current;
        if (
          target &&
          target.getClientRects().length > 0 &&
          !onScreenRef.current
        ) {
          await new Promise<void>((resolve) => {
            resumeRef.current = resolve;
          });
          if (cancelledRef.current || gen !== runGenRef.current) return;
        }
        await run();
      }
    }

    void run();

    return () => {
      cancelledRef.current = true;
      resumeRef.current?.();
      resumeRef.current = null;
      if (delayRef.current) {
        clearTimeout(delayRef.current);
        delayRef.current = null;
      }
      if (loopDelayRef.current) {
        clearTimeout(loopDelayRef.current);
        loopDelayRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, controls]);

  const childProps = (
    asChild && React.isValidElement(children)
      ? (children as React.ReactElement).props
      : {}
  ) as AnyProps;

  type Handler<E> = ((event: E) => void) | undefined;

  const handleMouseEnter = (event: React.MouseEvent<HTMLElement>) => {
    (childProps.onMouseEnter as Handler<typeof event>)?.(event);
    onMouseEnter?.(event as React.MouseEvent<HTMLSpanElement>);
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLElement>) => {
    (childProps.onMouseLeave as Handler<typeof event>)?.(event);
    onMouseLeave?.(event as React.MouseEvent<HTMLSpanElement>);
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
    (childProps.onPointerEnter as Handler<typeof event>)?.(event);
    onPointerEnter?.(event as React.PointerEvent<HTMLSpanElement>);
    if (animateOnHover && event.pointerType !== 'touch')
      startAnimation(animateOnHover);
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    (childProps.onPointerLeave as Handler<typeof event>)?.(event);
    onPointerLeave?.(event as React.PointerEvent<HTMLSpanElement>);
    if (animateOnHover || animateOnTap) stopAnimation();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    (childProps.onPointerDown as Handler<typeof event>)?.(event);
    onPointerDown?.(event as React.PointerEvent<HTMLSpanElement>);
    if (animateOnTap) startAnimation(animateOnTap);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLElement>) => {
    (childProps.onPointerUp as Handler<typeof event>)?.(event);
    onPointerUp?.(event as React.PointerEvent<HTMLSpanElement>);
    if (animateOnTap) stopAnimation();
  };

  const handlePointerCancel = (event: React.PointerEvent<HTMLElement>) => {
    (childProps.onPointerCancel as Handler<typeof event>)?.(event);
    onPointerCancel?.(event as React.PointerEvent<HTMLSpanElement>);
    if (animateOnTap) stopAnimation();
  };

  const handlers = {
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    onPointerEnter: handlePointerEnter,
    onPointerLeave: handlePointerLeave,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
  };

  const content = asChild ? (
    <Slot ref={inViewRef} {...(props as DOMMotionProps)} {...handlers}>
      {children}
    </Slot>
  ) : (
    <motion.span ref={inViewRef} {...props} {...handlers}>
      {children}
    </motion.span>
  );

  return (
    <AnimateIconContext
      value={{
        controls,
        animation: currentAnimation,
        loop,
        loopDelay,
        active: playing,
        animate,
        initialOnAnimateEnd,
        completeOnStop,
        persistOnAnimateEnd,
        delay,
        speed,
        startsAnimated,
      }}
    >
      {content}
    </AnimateIconContext>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 IconWrapper                                */
/* -------------------------------------------------------------------------- */

const pathClassName = 'animate-ui-icon-path';

const PATH_STYLE = `.${pathClassName} [stroke-dasharray='1 1'],.${pathClassName} [stroke-dasharray='1px 1px']{stroke-dasharray:1px 0px!important}`;

function IconPathStyle() {
  return (
    <style href="animate-ui-icon-path" precedence="animate-ui">
      {PATH_STYLE}
    </style>
  );
}

/**
 * Normalises lucide-style props (size, strokeWidth, absoluteStrokeWidth, aria-hidden)
 * before handing off to the upstream wrapper logic.
 */
function IconWrapper<T extends string>({
  size = 24,
  strokeWidth,
  absoluteStrokeWidth,
  ...rest
}: IconWrapperProps<T>) {
  const context = React.use(AnimateIconContext);
  const animation = rest.animation ?? context?.animation;
  const drawsPaths = animation === 'path' || animation === 'path-loop';

  const labelled =
    rest['aria-label'] != null || rest['aria-labelledby'] != null;

  let resolvedStroke = strokeWidth;
  if (absoluteStrokeWidth) {
    const base = Number(strokeWidth ?? 2);
    const px = Number(size);
    if (Number.isFinite(base) && Number.isFinite(px) && px > 0)
      resolvedStroke = (base * 24) / px;
  }

  const normalised = {
    'aria-hidden': labelled ? undefined : true,
    ...rest,
    size,
    // Only override the icon's built-in strokeWidth when one was provided.
    ...(resolvedStroke !== undefined ? { strokeWidth: resolvedStroke } : {}),
  } as IconWrapperProps<T>;

  return (
    <>
      {drawsPaths && <IconPathStyle />}
      <IconWrapperContent {...normalised} />
    </>
  );
}

function IconWrapperContent<T extends string>({
  size = 24,
  animation: animationProp,
  animate,
  animateOnHover,
  animateOnTap,
  animateOnView,
  animateOnViewMargin,
  animateOnViewOnce,
  icon: IconComponent,
  loop,
  loopDelay,
  persistOnAnimateEnd,
  initialOnAnimateEnd,
  delay,
  speed,
  completeOnStop,
  initial,
  className,
  ...props
}: IconWrapperProps<T>) {
  const context = React.use(AnimateIconContext);

  if (context) {
    const {
      controls,
      animation: parentAnimation,
      loop: parentLoop,
      loopDelay: parentLoopDelay,
      active: parentActive,
      animate: parentAnimate,
      persistOnAnimateEnd: parentPersistOnAnimateEnd,
      initialOnAnimateEnd: parentInitialOnAnimateEnd,
      delay: parentDelay,
      speed: parentSpeed,
      completeOnStop: parentCompleteOnStop,
    } = context;

    const hasOverrides =
      animate !== undefined ||
      animateOnHover !== undefined ||
      animateOnTap !== undefined ||
      animateOnView !== undefined ||
      loop !== undefined ||
      loopDelay !== undefined ||
      initialOnAnimateEnd !== undefined ||
      persistOnAnimateEnd !== undefined ||
      delay !== undefined ||
      speed !== undefined ||
      completeOnStop !== undefined;

    if (hasOverrides) {
      const inheritedAnimate: Trigger = parentActive
        ? (animationProp ?? parentAnimation ?? 'default')
        : false;

      const finalAnimate: Trigger = (animate ?? inheritedAnimate) as Trigger;

      return (
        <AnimateIcon
          animate={finalAnimate}
          animateOnHover={animateOnHover}
          animateOnTap={animateOnTap}
          animateOnView={animateOnView}
          animateOnViewMargin={animateOnViewMargin}
          animateOnViewOnce={animateOnViewOnce}
          animation={animationProp ?? parentAnimation}
          loop={loop ?? parentLoop}
          loopDelay={loopDelay ?? parentLoopDelay}
          persistOnAnimateEnd={persistOnAnimateEnd ?? parentPersistOnAnimateEnd}
          initialOnAnimateEnd={initialOnAnimateEnd ?? parentInitialOnAnimateEnd}
          delay={delay}
          speed={speed ?? parentSpeed}
          completeOnStop={completeOnStop ?? parentCompleteOnStop}
          initial={initial as HTMLMotionProps<'span'>['initial']}
          asChild
        >
          <IconComponent
            size={size}
            className={cn(
              className,
              ((animationProp ?? parentAnimation) === 'path' ||
                (animationProp ?? parentAnimation) === 'path-loop') &&
                pathClassName,
            )}
            {...props}
          />
        </AnimateIcon>
      );
    }

    const animationToUse = animationProp ?? parentAnimation;
    const loopToUse = parentLoop;
    const loopDelayToUse = parentLoopDelay;

    return (
      <AnimateIconContext
        value={{
          controls,
          animation: animationToUse,
          loop: loopToUse,
          loopDelay: loopDelayToUse,
          active: parentActive,
          animate: parentAnimate,
          initialOnAnimateEnd: parentInitialOnAnimateEnd,
          persistOnAnimateEnd: parentPersistOnAnimateEnd,
          delay: parentDelay,
          speed: parentSpeed,
          completeOnStop: parentCompleteOnStop,
          startsAnimated: context.startsAnimated,
        }}
      >
        <IconComponent
          size={size}
          className={cn(
            className,
            (animationToUse === 'path' || animationToUse === 'path-loop') &&
              pathClassName,
          )}
          {...props}
        />
      </AnimateIconContext>
    );
  }

  if (
    animate !== undefined ||
    animateOnHover !== undefined ||
    animateOnTap !== undefined ||
    animateOnView !== undefined ||
    animationProp !== undefined
  ) {
    return (
      <AnimateIcon
        animate={animate}
        animateOnHover={animateOnHover}
        animateOnTap={animateOnTap}
        animateOnView={animateOnView}
        animateOnViewMargin={animateOnViewMargin}
        animateOnViewOnce={animateOnViewOnce}
        animation={animationProp}
        loop={loop}
        loopDelay={loopDelay}
        delay={delay}
        speed={speed}
        completeOnStop={completeOnStop}
        persistOnAnimateEnd={persistOnAnimateEnd}
        initialOnAnimateEnd={initialOnAnimateEnd}
        initial={initial as HTMLMotionProps<'span'>['initial']}
        asChild
      >
        <IconComponent
          size={size}
          className={cn(
            className,
            (animationProp === 'path' || animationProp === 'path-loop') &&
              pathClassName,
          )}
          {...props}
        />
      </AnimateIcon>
    );
  }

  return (
    <IconComponent
      size={size}
      className={cn(
        className,
        (animationProp === 'path' || animationProp === 'path-loop') &&
          pathClassName,
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Variants                                  */
/* -------------------------------------------------------------------------- */

function resolveVariants<
  V extends { default: T; [key: string]: T },
  T extends Record<string, Variants>,
>(animations: V, animationType: string): T {
  if (!(animationType in staticAnimations))
    return (animations[animationType as keyof V] as T) ?? animations.default;

  const variant = staticAnimations[animationType as StaticAnimations];
  const result = {} as T;
  for (const key in animations.default) {
    if (
      (animationType === 'path' || animationType === 'path-loop') &&
      key.includes('group')
    )
      continue;
    result[key] = variant as T[Extract<keyof T, string>];
  }
  return result;
}

const TIME_KEYS = new Set([
  'duration',
  'delay',
  'repeatDelay',
  'delayChildren',
  'staggerChildren',
]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LooseProps = Record<string, any>;

function isPlainObject(value: unknown): value is LooseProps {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function scaleTiming(transition: LooseProps, factor: number) {
  const result: LooseProps = {};
  for (const key in transition) {
    const value = transition[key];
    if (typeof value === 'number' && TIME_KEYS.has(key))
      result[key] = value * factor;
    else if (typeof value === 'number' && key === 'stiffness')
      result[key] = value / (factor * factor);
    else if (typeof value === 'number' && key === 'damping')
      result[key] = value / factor;
    else if (isPlainObject(value)) result[key] = scaleTiming(value, factor);
    else result[key] = value;
  }
  return result;
}

function scaleTarget(target: unknown, factor: number): unknown {
  if (typeof target === 'function')
    return (...args: unknown[]) =>
      scaleTarget((target as (...a: unknown[]) => unknown)(...args), factor);
  if (!isPlainObject(target) || !isPlainObject(target.transition))
    return target;
  return { ...target, transition: scaleTiming(target.transition, factor) };
}

function scaleVariants<T extends Record<string, Variants>>(
  variants: T,
  factor: number,
): T {
  const result = {} as LooseProps;
  for (const element in variants) {
    const elementVariants = variants[element] as LooseProps;
    const scaled: LooseProps = {};
    for (const name in elementVariants)
      scaled[name] = scaleTarget(elementVariants[name], factor);
    result[element] = scaled;
  }
  return result as T;
}

function useIconVariants<
  V extends { default: T; [key: string]: T },
  T extends Record<string, Variants>,
>(animations: V): T {
  const { animation, speed = 1, startsAnimated } = useAnimateIconContext();
  const tempo = React.use(IconTempoContext);
  const factor = tempo / speed;
  return React.useMemo(() => {
    const resolved = resolveVariants<V, T>(animations, animation);
    const variants = factor === 1 ? resolved : scaleVariants(resolved, factor);
    if (!startsAnimated) return variants;
    // Mounted animated (`initial` false): each part starts where `animate` takes it.
    const result = {} as LooseProps;
    for (const part in variants) {
      const own = variants[part] as LooseProps;
      const target = own.animate;
      if (!isPlainObject(target)) result[part] = own;
      else {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { transition: _transition, ...at } = target;
        result[part] = { ...own, initial: at };
      }
    }
    return result as T;
  }, [animations, animation, factor, startsAnimated]);
}

const getVariants = useIconVariants;

export {
  pathClassName,
  IconPathStyle,
  staticAnimations,
  AnimateIcon,
  AnimateIcon as AnimatedIconGroup,
  IconWrapper,
  IconTempoContext,
  ReducedMotionContext,
  useAnimateIconContext,
  useIconVariants,
  useShouldReduceMotion,
  getVariants,
  type IconProps,
  type IconWrapperProps,
  type AnimateIconProps,
  type AnimateIconContextValue,
  type ReducedMotion,
  type StaticAnimations,
};
