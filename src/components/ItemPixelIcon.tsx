import React, { useState } from 'react';
import { getRiotItemIconUrl, ITEMS } from '../data/items';
import { ItemId } from '../types/game';

interface ItemPixelIconProps {
  itemId: ItemId;
  size?: number;
}

/**
 * Renders the 100% OFFICIAL Riot Data Dragon 16.23.1 TFT Set 19 Item / Emblem / Consumable Icon
 * with an automatic crisp fallback badge if offline.
 */
export const ItemPixelIcon: React.FC<ItemPixelIconProps> = ({ itemId, size = 24 }) => {
  const [failed, setFailed] = useState(false);
  const riotUrl = getRiotItemIconUrl(itemId);
  const def = ITEMS[itemId];

  if (riotUrl && !failed) {
    return (
      <img
        src={riotUrl}
        alt={def?.name || itemId}
        width={size}
        height={size}
        draggable={false}
        onError={() => setFailed(true)}
        style={{
          width: size,
          height: size,
          objectFit: 'cover',
          borderRadius: 3,
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    );
  }

  return (
    <span
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.max(11, Math.round(size * 0.65)),
        lineHeight: 1,
        color: def?.color || '#facc15',
      }}
    >
      {def?.icon || '◆'}
    </span>
  );
};
