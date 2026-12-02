import React from 'react';

interface LaurelIconProps {
  side?: 'left' | 'right';
  className?: string;
}

const LEAF_PATH = 'M0 0 C-1.5 -1.4 -1.4 -3.6 0 -5.0 C1.4 -3.6 1.5 -1.4 0 0 Z';

const LeftBranch: React.FC = () => (
  <g>
    <path
      d="M14.5 25.5 C7.5 22.5 5.2 12.0 11.8 4.0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path d={LEAF_PATH} transform="translate(11.6, 23.0) rotate(-82) scale(0.85)" />
    <path d={LEAF_PATH} transform="translate(11.3, 22.4) rotate(-32) scale(0.85)" />
    <path d={LEAF_PATH} transform="translate(8.1, 19.8) rotate(-56) scale(0.95)" />
    <path d={LEAF_PATH} transform="translate(8.2, 19.2) rotate(-8) scale(0.95)" />
    <path d={LEAF_PATH} transform="translate(6.2, 15.4) rotate(-32) scale(1.0)" />
    <path d={LEAF_PATH} transform="translate(6.6, 14.8) rotate(14) scale(1.0)" />
    <path d={LEAF_PATH} transform="translate(6.5, 10.8) rotate(-8) scale(0.98)" />
    <path d={LEAF_PATH} transform="translate(7.1, 10.2) rotate(36) scale(0.95)" />
    <path d={LEAF_PATH} transform="translate(8.7, 6.8) rotate(18) scale(0.9)" />
    <path d={LEAF_PATH} transform="translate(9.3, 6.3) rotate(60) scale(0.85)" />
    <path d={LEAF_PATH} transform="translate(11.6, 4.0) rotate(52) scale(0.85)" />
  </g>
);

const LaurelIcon: React.FC<LaurelIconProps> = ({ side = 'left', className = 'w-2.5 h-5' }) => {
  return (
    <svg
      viewBox="3 1 12.8 25.5"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {side === 'left' ? (
        <LeftBranch />
      ) : (
        <g transform="translate(18.8, 0) scale(-1, 1)">
          <LeftBranch />
        </g>
      )}
    </svg>
  );
};

export default LaurelIcon;
