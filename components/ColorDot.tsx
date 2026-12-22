import type { EnvColor } from '@/types/env';
import { getColorHex } from '@/utils/badge';

interface ColorDotProps {
  color: EnvColor;
  size?: number;
  className?: string;
}

export function ColorDot({ color, size = 8, className = '' }: ColorDotProps) {
  const hex = getColorHex(color);
  return (
    <span
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: hex,
        boxShadow: `0 0 6px 0 ${hex}80`,
      }}
    />
  );
}
