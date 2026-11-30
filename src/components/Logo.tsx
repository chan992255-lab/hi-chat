import { cn } from '../lib/cn';

interface Props {
  size?: number;
  className?: string;
}

let seq = 0;

/** The Hi mark: a gradient tile with a speech bubble. */
export default function Logo({ size = 40, className }: Props) {
  const id = `hi-mark-${(seq++ % 3) + 1}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8B7BFF" />
          <stop offset="1" stopColor="#22C7B8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <path
        d="M19 26.6c0-3.1 2.5-5.6 5.6-5.6h14.8c3.1 0 5.6 2.5 5.6 5.6v9.6c0 3.1-2.5 5.6-5.6 5.6h-11l-6.4 5.9c-1 .9-2.9.2-2.9-1.2V26.6z"
        fill="#fff"
        opacity="0.96"
      />
      <circle cx="27" cy="31.6" r="1.9" fill="#6C5CE7" />
      <circle cx="33" cy="31.6" r="1.9" fill="#6C5CE7" />
      <circle cx="39" cy="31.6" r="1.9" fill="#6C5CE7" />
    </svg>
  );
}
