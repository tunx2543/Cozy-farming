import React from 'react';

export const ItemIcon: React.FC<{ itemId: string; size?: number }> = ({ itemId, size = 24 }) => {
  const s = size;
  if (itemId === 'hoe') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19L15 9" stroke="#7c4a24" strokeWidth="3" strokeLinecap="square" />
        <path d="M13 6L19 12L16 14L11 9Z" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
      </svg>
    );
  }
  if (itemId === 'watering_can') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="10" width="10" height="9" rx="1" fill="#38bdf8" stroke="#1e3a5f" strokeWidth="1.8" />
        <path d="M16 12L21 8L22 10L16 15" fill="#7dd3fc" stroke="#1e3a5f" strokeWidth="1.4" />
        <path d="M8 10V7H14V10" fill="none" stroke="#1e3a5f" strokeWidth="1.8" />
      </svg>
    );
  }
  if (itemId === 'hand') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12H19L17 19H7L5 12Z" fill="#d99b52" stroke="#4d2c12" strokeWidth="1.8" />
        <path d="M8 12C8 8 16 8 16 12" fill="none" stroke="#4d2c12" strokeWidth="1.8" />
      </svg>
    );
  }
  if (itemId.startsWith('seed_')) {
    const colorMap: Record<string, string> = {
      seed_turnip: '#f5f0e6',
      seed_strawberry: '#f43f5e',
      seed_corn: '#facc15',
      seed_tomato: '#ef4444',
      seed_pumpkin: '#f97316',
      seed_sweet_potato: '#a855f7',
      seed_winter_radish: '#7dd3fc',
      seed_moonflower: '#fde047',
    };
    const dot = colorMap[itemId] || '#84cc16';
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="4" width="14" height="16" rx="2" fill="#e7d3ad" stroke="#4d2c12" strokeWidth="1.8" />
        <circle cx="12" cy="13" r="4" fill={dot} stroke="#4d2c12" strokeWidth="1.2" />
        <path d="M5 8H19" stroke="#4d2c12" strokeWidth="1.4" />
      </svg>
    );
  }
  if (itemId === 'strawberry') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 6C8 6 6 10 8 15C9.5 18.5 12 20 12 20C12 20 14.5 18.5 16 15C18 10 16 6 12 6Z" fill="#e11d48" stroke="#4c0519" strokeWidth="1.6" />
        <path d="M8 6L12 8L16 6L12 4Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
      </svg>
    );
  }
  if (itemId === 'turnip' || itemId === 'winter_radish') {
    const fill = itemId === 'winter_radish' ? '#bae6fd' : '#faf5ef';
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 8L12 3L16 8" fill="#4ade80" stroke="#14532d" strokeWidth="1.5" />
        <circle cx="12" cy="14" r="6" fill={fill} stroke="#3f2e21" strokeWidth="1.6" />
      </svg>
    );
  }
  if (itemId === 'corn') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="11" rx="4" ry="7" fill="#facc15" stroke="#713f12" strokeWidth="1.6" />
        <path d="M7 13L12 20L17 13" fill="#4ade80" stroke="#14532d" strokeWidth="1.4" />
      </svg>
    );
  }
  if (itemId === 'tomato') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="13" r="6.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.6" />
        <path d="M9 7L12 9L15 7L12 5Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
      </svg>
    );
  }
  if (itemId === 'pumpkin') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="10.5" y="4" width="3" height="4" fill="#15803d" stroke="#14532d" strokeWidth="1.2" />
        <ellipse cx="12" cy="14" rx="7.5" ry="6" fill="#f97316" stroke="#7c2d12" strokeWidth="1.6" />
        <ellipse cx="12" cy="14" rx="3" ry="6" fill="none" stroke="#9a3412" strokeWidth="1.2" />
      </svg>
    );
  }
  if (itemId === 'sweet_potato') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="13" rx="7" ry="4.5" transform="rotate(-20 12 13)" fill="#9d174d" stroke="#500724" strokeWidth="1.6" />
      </svg>
    );
  }
  if (itemId === 'moonflower') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="10" r="6" fill="#fde047" stroke="#854d0e" strokeWidth="1.5" />
        <circle cx="12" cy="10" r="2.5" fill="#fffbeb" />
        <path d="M12 16V21" stroke="#15803d" strokeWidth="2.2" />
      </svg>
    );
  }
  if (itemId === 'blue_feather') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18 4C12 5 7 10 6 19C12 17 17 12 18 4Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.6" />
        <path d="M6 19L15 8" stroke="#e0f2fe" strokeWidth="1.4" />
      </svg>
    );
  }
  if (itemId === 'sprinkler') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 19H15L14 10H10L9 19Z" fill="#d97706" stroke="#451a03" strokeWidth="1.5" />
        <path d="M6 8H18" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (itemId === 'scarecrow') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 10V21M6 12H18" stroke="#78350f" strokeWidth="2.4" />
        <circle cx="12" cy="8" r="3" fill="#fde68a" stroke="#451a03" strokeWidth="1.4" />
        <path d="M7 6H17L12 3Z" fill="#f59e0b" stroke="#451a03" strokeWidth="1.3" />
      </svg>
    );
  }
  if (itemId === 'greenhouse_bed') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="8" width="16" height="11" fill="#93c5fd" stroke="#1e3a8a" strokeWidth="1.6" />
        <path d="M4 12L12 5L20 12" fill="#bae6fd" stroke="#b45309" strokeWidth="1.6" />
      </svg>
    );
  }
  if (itemId === 'fertilizer') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="6" width="12" height="14" rx="2" fill="#84cc16" stroke="#365314" strokeWidth="1.6" />
        <path d="M12 10L15 15H9L12 10Z" fill="#fef08a" />
      </svg>
    );
  }
  if (itemId === 'energy_bento') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="7" width="16" height="11" rx="2" fill="#7c2d12" stroke="#2c1708" strokeWidth="1.6" />
        <rect x="6" y="9" width="6" height="7" fill="#fffbeb" />
        <rect x="13" y="9" width="5" height="3" fill="#fb923c" />
        <rect x="13" y="13" width="5" height="3" fill="#4ade80" />
      </svg>
    );
  }
  if (itemId === 'flower_bouquet') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 12L12 21L16 12Z" fill="#f3d5a5" stroke="#5a3820" strokeWidth="1.5" />
        <circle cx="9" cy="9" r="3" fill="#f43f5e" stroke="#4c0519" strokeWidth="1.2" />
        <circle cx="15" cy="9" r="3" fill="#fb7185" stroke="#4c0519" strokeWidth="1.2" />
        <circle cx="12" cy="6.5" r="3" fill="#fde047" stroke="#713f12" strokeWidth="1.2" />
      </svg>
    );
  }
  if (itemId === 'lucky_hat') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="15" rx="9" ry="3.5" fill="#f59e0b" stroke="#451a03" strokeWidth="1.5" />
        <path d="M7 14L8.5 7H15.5L17 14Z" fill="#fbbf24" stroke="#451a03" strokeWidth="1.5" />
        <path d="M7.5 12.5H16.5" stroke="#dc2626" strokeWidth="2" />
      </svg>
    );
  }
  if (itemId === 'miracle_elixir') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="10" y="4" width="4" height="3" fill="#92400e" />
        <path d="M9 7H15L18 14C18 18 15 20 12 20C9 20 6 18 6 14L9 7Z" fill="#34d399" stroke="#064e3b" strokeWidth="1.6" />
        <circle cx="11" cy="13" r="1.5" fill="#d1fae5" />
      </svg>
    );
  }
  if (itemId === 'egg' || itemId === 'milk' || itemId === 'wool') {
    const fill = itemId === 'milk' ? '#e0f2fe' : '#fef9c3';
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="13" rx="5.5" ry="7" fill={fill} stroke="#4d2c12" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="5" width="14" height="14" rx="3" fill="#fbbf24" stroke="#4d2c12" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3" fill="#fef3c7" />
    </svg>
  );
};
