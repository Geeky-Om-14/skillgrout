import React from 'react';
import { Loader2 } from 'lucide-react';

export type DinoButtonVariant = 'orange' | 'lime' | 'cyan' | 'violet' | 'dark' | 'outline' | 'danger';
export type DinoButtonSize = 'sm' | 'md' | 'lg';

interface DinoSpriteProps {
  className?: string;
  bodyColor?: string;
  bellyColor?: string;
  dustColor?: string;
}

export const RunningDinoSprite: React.FC<DinoSpriteProps> = ({
  className = 'w-5 h-5',
  bodyColor = 'currentColor',
  bellyColor = '#FFFFFF',
  dustColor = '#FF5D22',
}) => {
  return (
    <svg
      viewBox="0 0 18 15"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="dino-dust-puff">
        <rect x="0" y="12" width="1.5" height="1.5" fill={dustColor} />
        <rect x="2" y="13" width="1" height="1" fill={dustColor} opacity="0.7" />
      </g>

      <g className="dino-sprite-bob">
        <rect x="2" y="7" width="1.5" height="2" fill={bodyColor} />
        <rect x="3" y="8" width="2" height="2" fill={bodyColor} />
        <rect x="5" y="6" width="5" height="5" fill={bodyColor} />
        <rect x="6" y="8" width="3" height="2.5" fill={bellyColor} opacity="0.32" />
        <rect x="10" y="7.5" width="2" height="1.2" fill={bodyColor} />
        <rect x="11.2" y="8.5" width="1" height="1" fill={bodyColor} />
        <rect x="8.5" y="2" width="6.5" height="4.5" fill={bodyColor} />
        <rect x="10" y="5.2" width="4" height="1" fill={bodyColor} />
        <rect x="10.2" y="3" width="1.3" height="1.3" fill={bellyColor} />
        <rect x="10.7" y="3.3" width="0.6" height="0.6" fill="#121212" />
        <rect x="7" y="4.5" width="1" height="1.5" fill={dustColor} />
        <rect x="5.2" y="6" width="1" height="1.2" fill={dustColor} />

        <g className="dino-leg-front">
          <rect x="6" y="11" width="1.5" height="2.5" fill={bodyColor} />
          <rect x="6" y="13.2" width="2.4" height="1" fill={bodyColor} />
        </g>
        <g className="dino-leg-back">
          <rect x="8.8" y="11" width="1.5" height="2.5" fill={bodyColor} />
          <rect x="8.8" y="13.2" width="2.4" height="1" fill={bodyColor} />
        </g>
      </g>
    </svg>
  );
};

interface DinoButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: DinoButtonVariant;
  size?: DinoButtonSize;
  loading?: boolean;
  loadingText?: string;
  showDino?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<
  DinoButtonVariant,
  {
    base: string;
    shadow: string;
    dinoBody: string;
    dinoDust: string;
  }
> = {
  orange: {
    base: 'bg-[#FF5D22] text-[#121212] border-[#121212] ring-1 ring-[#FF5D22]/40 hover:bg-[#D4FF33] hover:text-[#121212] hover:ring-[#D4FF33]',
    shadow: 'shadow-[4px_4px_0px_#D4FF33] hover:shadow-[6px_6px_0px_#FF5D22] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#121212',
    dinoDust: '#FFF8F0',
  },
  lime: {
    base: 'bg-[#D4FF33] text-[#121212] border-[#121212] ring-1 ring-[#D4FF33]/40 hover:bg-[#22D3EE] hover:text-[#121212] hover:ring-[#22D3EE]',
    shadow: 'shadow-[4px_4px_0px_#FF5D22] hover:shadow-[6px_6px_0px_#A855F7] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#121212',
    dinoDust: '#FF5D22',
  },
  cyan: {
    base: 'bg-[#22D3EE] text-[#121212] border-[#121212] ring-1 ring-[#22D3EE]/40 hover:bg-[#D4FF33] hover:text-[#121212] hover:ring-[#D4FF33]',
    shadow: 'shadow-[4px_4px_0px_#A855F7] hover:shadow-[6px_6px_0px_#FF5D22] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#121212',
    dinoDust: '#A855F7',
  },
  violet: {
    base: 'bg-[#A855F7] text-[#F5F3EE] border-[#121212] ring-1 ring-[#A855F7]/50 hover:bg-[#FF5D22] hover:text-[#121212] hover:ring-[#FF5D22]',
    shadow: 'shadow-[4px_4px_0px_#22D3EE] hover:shadow-[6px_6px_0px_#D4FF33] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#F5F3EE',
    dinoDust: '#D4FF33',
  },
  dark: {
    base: 'bg-[#1F1F24] text-[#F5F3EE] border-white/25 hover:bg-[#22D3EE] hover:text-[#121212] hover:border-[#22D3EE]',
    shadow: 'shadow-[4px_4px_0px_#22D3EE] hover:shadow-[6px_6px_0px_#FF5D22] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#D4FF33',
    dinoDust: '#FF5D22',
  },
  outline: {
    base: 'bg-[#16161A] text-[#F5F3EE] border-white/20 hover:bg-[#F5F3EE] hover:text-[#121212] hover:border-[#F5F3EE]',
    shadow: 'shadow-[3px_3px_0px_rgba(255,255,255,0.2)] hover:shadow-[5px_5px_0px_#FF5D22] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#FF5D22',
    dinoDust: '#22D3EE',
  },
  danger: {
    base: 'bg-[#221A1D] text-rose-200 border-rose-500/40 hover:bg-rose-500 hover:text-[#121212] hover:border-rose-500',
    shadow: 'shadow-[3px_3px_0px_rgba(244,63,94,0.4)] hover:shadow-[5px_5px_0px_#F43F5E] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
    dinoBody: '#FDA4AF',
    dinoDust: '#F43F5E',
  },
};

const SIZE_CLASSES: Record<DinoButtonSize, string> = {
  sm: 'px-4 py-2 text-[13px] sm:text-sm min-h-[40px]',
  md: 'px-5.5 py-2.5 text-sm sm:text-[15px] min-h-[44px]',
  lg: 'px-7 py-3.5 text-[15px] sm:text-base min-h-[50px]',
};

export const DinoButton: React.FC<DinoButtonProps> = ({
  variant = 'orange',
  size = 'md',
  loading = false,
  loadingText,
  showDino = true,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const styles = VARIANT_CLASSES[variant];
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`dino-btn-trigger group relative overflow-hidden inline-flex items-center justify-center gap-2.5 font-bold tracking-[0.01em] border-2 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:translate-y-0 hover:-translate-y-0.5 ${
        SIZE_CLASSES[size]
      } ${styles.base} ${styles.shadow} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="dino-sheen pointer-events-none absolute inset-y-0 left-0 w-12 bg-white/35"
      />

      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin relative z-10 shrink-0" />
          <span className="relative z-10">{loadingText || children}</span>
        </>
      ) : (
        <>
          {showDino && (
            <RunningDinoSprite
              className="w-5 h-4 relative z-10 shrink-0 transition-transform duration-150 group-hover:scale-110"
              bodyColor={styles.dinoBody}
              dustColor={styles.dinoDust}
            />
          )}
          {!showDino && leftIcon && (
            <span className="relative z-10 inline-flex items-center shrink-0">
              {leftIcon}
            </span>
          )}
          <span className="relative z-10">{children}</span>
          {rightIcon && (
            <span className="relative z-10 inline-flex items-center transition-transform duration-150 group-hover:translate-x-0.5">
              {rightIcon}
            </span>
          )}
        </>
      )}
    </button>
  );
};

interface TactileLinkButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: DinoButtonVariant;
  size?: DinoButtonSize;
  showDino?: boolean;
  rightIcon?: React.ReactNode;
}

export const TactileLinkButton: React.FC<TactileLinkButtonProps> = ({
  variant = 'cyan',
  size = 'sm',
  showDino = false,
  rightIcon,
  className = '',
  children,
  ...rest
}) => {
  const styles = VARIANT_CLASSES[variant];
  return (
    <a
      className={`dino-btn-trigger group relative overflow-hidden inline-flex items-center justify-center gap-2 font-bold tracking-[0.01em] border-2 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 ${
        SIZE_CLASSES[size]
      } ${styles.base} ${styles.shadow} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="dino-sheen pointer-events-none absolute inset-y-0 left-0 w-12 bg-white/35"
      />
      {showDino && (
        <RunningDinoSprite
          className="w-4 h-3.5 relative z-10 shrink-0"
          bodyColor={styles.dinoBody}
          dustColor={styles.dinoDust}
        />
      )}
      <span className="relative z-10">{children}</span>
      {rightIcon && (
        <span className="relative z-10 inline-flex items-center transition-transform duration-150 group-hover:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </a>
  );
};
