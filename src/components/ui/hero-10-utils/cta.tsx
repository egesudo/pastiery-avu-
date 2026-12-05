import * as React from 'react';
import type { VariantProps } from 'class-variance-authority';

import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface CtaProps {
  ctaEnabled: boolean;
  text: string;
  link?: string;
  variant?: VariantProps<typeof buttonVariants>['variant'];
  size?: VariantProps<typeof buttonVariants>['size'];
  className?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  trailingDecoration?: React.ReactNode;
  onClick?: () => void;
}

export function Cta({ cta }: Readonly<{ cta: CtaProps }>) {
  if (!cta.ctaEnabled) {
    return null;
  }

  const variant = cta.variant ?? 'default';
  const bakeryStyles =
    variant === 'outline'
      ? 'rounded-full min-h-[48px] px-7 py-3.5 bg-[#FFFDF9] text-[#3E2723] border-[#3E2723]/18 text-sm sm:text-base font-semibold shadow-xs hover:bg-[#F3ECE1] active:scale-[0.96] transition-all whitespace-nowrap shrink-0'
      : 'rounded-full min-h-[48px] px-7 py-3.5 bg-[#4F6A1A] text-white text-sm sm:text-base font-semibold shadow-warm hover:bg-[#415815] active:scale-[0.96] transition-all whitespace-nowrap shrink-0';

  const content = (
    <>
      {cta.leftIcon}
      <span>{cta.text}</span>
      {cta.rightIcon}
      {cta.trailingDecoration}
    </>
  );

  if (cta.link) {
    return (
      <Button
        asChild
        variant={variant}
        size={cta.size ?? 'lg'}
        className={cn('group relative gap-2', bakeryStyles, cta.className)}
      >
        <a href={cta.link} onClick={cta.onClick}>
          {content}
        </a>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={cta.size ?? 'lg'}
      onClick={cta.onClick}
      className={cn('group relative gap-2 cursor-pointer', bakeryStyles, cta.className)}
    >
      {content}
    </Button>
  );
}
