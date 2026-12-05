'use client';

import * as React from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';

import { cn } from '@/lib/utils';
import { Cta, type CtaProps } from '@/components/ui/hero-10-utils/cta';
import { Icon } from '@/components/ui/IconRegistry';

export interface Hero10Props {
  id?: string;
  kicker?: string;
  title: string;
  titleLine2Prefix?: string;
  titleHighlight?: string;
  description: string;
  socialProof?: string;
  images: string[];
  imageFallbacks?: string[];
  imageAlts?: string[];
  animation?: 'none' | 'subtle';
  primaryCTA: CtaProps;
  secondaryCTA?: CtaProps;
  variant?: 'standard' | 'compact';
  className?: string;
}

const variantStyles = {
  standard: {
    section: 'pt-24 sm:pt-28 pb-16 sm:pb-24',
    title: 'text-3xl sm:text-4xl md:text-5xl',
    description: 'max-w-xl text-sm sm:text-base leading-relaxed',
    header: 'gap-4 sm:gap-5',
    content: 'gap-8 sm:gap-10',
    fan: 'max-w-3xl',
    fanCard: 'aspect-4/5',
  },
  compact: {
    section: 'pt-24 sm:pt-26 pb-14 sm:pb-20',
    title: 'text-2xl sm:text-3xl md:text-4xl',
    description: 'max-w-md text-sm leading-relaxed',
    header: 'gap-4',
    content: 'gap-6 sm:gap-8',
    fan: 'max-w-2xl',
    fanCard: 'aspect-4/5',
  },
} as const;

const fanSlots = [
  { width: 'w-[38%]', layout: '-mr-8 z-10', rotate: -6, x: 48, ty: 24 },
  { width: 'w-[42%]', layout: 'z-20', rotate: 0, x: 0, ty: -8 },
  { width: 'w-[38%]', layout: '-ml-8 z-10', rotate: 6, x: -48, ty: 24 },
];

const fanContainer: Variants = {
  hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
      delay: 0.25,
      delayChildren: 0.35,
      staggerChildren: 0.1,
    },
  },
};

const fanCard: Variants = {
  hidden: (slot: (typeof fanSlots)[number]) => ({
    x: slot.x,
    rotate: slot.rotate,
    y: slot.ty,
  }),
  visible: (slot: (typeof fanSlots)[number]) => ({
    x: 0,
    rotate: slot.rotate,
    y: slot.ty,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

function Reveal({
  active,
  variants,
  className,
  children,
}: Readonly<{
  active: boolean;
  variants?: Variants;
  className?: string;
  children: React.ReactNode;
}>) {
  if (!active) return <div className={className}>{children}</div>;

  return (
    <motion.div variants={variants ?? item} className={className}>
      {children}
    </motion.div>
  );
}

interface FanImageCardProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  slot: (typeof fanSlots)[number];
  cardAspect: string;
}

const FanImageCard: React.FC<FanImageCardProps> = ({
  src,
  fallbackSrc,
  alt,
  slot,
  cardAspect,
}) => {
  const [activeSrc, setActiveSrc] = React.useState(src);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setActiveSrc(src);
    setHasError(false);
  }, [src]);

  const handleImageError = () => {
    if (fallbackSrc && activeSrc !== fallbackSrc) {
      setActiveSrc(fallbackSrc);
      return;
    }
    setHasError(true);
  };

  return (
    <motion.div
      custom={slot}
      variants={fanCard}
      className={cn(
        'relative shrink-0 overflow-hidden rounded-2xl bg-[#F3ECE1] shadow-warm-lg outline outline-[#3B2314]/12',
        cardAspect,
        slot.width,
        slot.layout
      )}
    >
      {hasError ? (
        <div
          aria-label={alt}
          className="size-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br from-[#F3DFB5] via-[#FAF6F0] to-[#F3ECE1] text-[#3E2723]"
        >
          <Icon name="yas-pasta" size={32} variant="duotone" />
          <span className="text-xs font-medium text-[#5D4037]">{alt}</span>
        </div>
      ) : (
        <img
          src={activeSrc}
          alt={alt}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="size-full object-cover"
        />
      )}
    </motion.div>
  );
};

function ImageFan({
  images,
  imageFallbacks,
  imageAlts,
  cardAspect,
  animate,
}: Readonly<{
  images: string[];
  imageFallbacks?: string[];
  imageAlts?: string[];
  cardAspect: string;
  animate: boolean;
}>) {
  return (
    <motion.div
      className="relative flex w-full items-center justify-center py-4 sm:py-6"
      variants={fanContainer}
      initial={animate ? 'hidden' : false}
      whileInView={animate ? 'visible' : undefined}
      animate={animate ? undefined : 'visible'}
      viewport={{ once: true, amount: 'some' }}
    >
      {images.slice(0, 3).map((src, i) => {
        const slot = fanSlots[i] ?? fanSlots[1];
        return (
          <FanImageCard
            key={src}
            src={src}
            fallbackSrc={imageFallbacks?.[i]}
            alt={imageAlts?.[i] ?? ''}
            slot={slot}
            cardAspect={cardAspect}
          />
        );
      })}
    </motion.div>
  );
}

export function Hero10({
  id,
  kicker,
  title,
  titleLine2Prefix,
  titleHighlight,
  description,
  socialProof,
  images,
  imageFallbacks,
  imageAlts,
  animation = 'none',
  primaryCTA,
  secondaryCTA,
  variant = 'standard',
  className,
}: Readonly<Hero10Props>) {
  const reduce = useReducedMotion();
  const animate = animation === 'subtle' && !reduce;
  const vs = variantStyles[variant];

  const titleElement = title && (
    <h1
      id="main-hero-heading"
      className={cn(
        'text-foreground font-serif font-bold tracking-tight text-balance leading-[1.12]',
        vs.title
      )}
    >
      <span>{title}</span>
      {(titleLine2Prefix || titleHighlight) && (
        <>
          <br />
          <span className="text-balance">
            {titleLine2Prefix && <span>{titleLine2Prefix} </span>}
            {titleHighlight && (
              <span className="text-primary">{titleHighlight}</span>
            )}
          </span>
        </>
      )}
    </h1>
  );

  const descriptionElement = description && (
    <p className={cn('text-muted-foreground text-balance', vs.description)}>
      {description}
    </p>
  );

  const ctasElement = (primaryCTA?.ctaEnabled || secondaryCTA?.ctaEnabled) && (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
      {primaryCTA?.ctaEnabled && <Cta cta={primaryCTA} />}
      {secondaryCTA?.ctaEnabled && (
        <Cta
          cta={{ ...secondaryCTA, variant: secondaryCTA.variant ?? 'outline' }}
        />
      )}
    </div>
  );

  const socialProofElement = socialProof && (
    <p className="text-muted-foreground text-xs sm:text-sm font-medium">
      {socialProof}
    </p>
  );

  const mediaElement = images?.length ? (
    <ImageFan
      images={images}
      imageFallbacks={imageFallbacks}
      imageAlts={imageAlts}
      cardAspect={vs.fanCard}
      animate={animate}
    />
  ) : null;

  return (
    <section
      id={id}
      className={cn(
        'bg-background relative isolate w-full overflow-hidden scroll-mt-24',
        className
      )}
    >
      <motion.div
        className={cn(
          'relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 sm:px-6 text-center',
          vs.section,
          vs.content
        )}
        variants={animate ? container : undefined}
        initial={animate ? 'hidden' : false}
        whileInView={animate ? 'visible' : undefined}
        viewport={{ once: true, amount: 'some' }}
      >
        <Reveal
          active={animate}
          className={cn(
            'flex w-full max-w-3xl flex-col items-center',
            vs.header
          )}
        >
          {kicker && (
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#7A4A2B]">
              {kicker}
            </p>
          )}
          {titleElement}
          {descriptionElement}
        </Reveal>

        <Reveal active={animate} className="flex flex-col items-center gap-4">
          {ctasElement}
          {socialProofElement}
        </Reveal>

        <div className={cn('mx-auto w-full', vs.fan)}>{mediaElement}</div>
      </motion.div>
    </section>
  );
}

export default Hero10;
