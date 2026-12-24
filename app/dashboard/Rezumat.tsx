/** @jsxImportSource @/lib/jsx */
'use client';

import React from 'react';

export type RezItem = { label: string; value: string; sub?: string; tone?: 'ok' | 'bad' | 'acc' };

export function Rezumat({ items }: { items: RezItem[] }) {
  return (
    <div className="rez-grid">
      {items.map(x => (
        <div key={x.label} className={`rez-card ${x.tone ?? ''}`}>
          <div className="l">{x.label}</div>
          <div className="v">{x.value}</div>
          {x.sub && <div className="s">{x.sub}</div>}
        </div>
      ))}
    </div>
  );
}
