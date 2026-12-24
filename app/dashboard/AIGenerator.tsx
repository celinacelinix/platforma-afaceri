/** @jsxImportSource @/lib/jsx */
'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useMemo, Suspense, useEffect, useRef, useCallback } from 'react';
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import engine from '@/engine/src/engine.js';
import verdict from '@/engine/src/verdict.js';
import config from '@/engine/configs/restaurant.test.json';
import Capitol, { FieldDef } from '../components/Capitol';
import Capitol2Ghidat from '../components/Capitol2Ghidat';

import {
  asambleazaCapitol1, asambleazaCapitol2, asambleazaCapitol3,
  asambleazaCapitol4, asambleazaCapitol5, asambleazaCapitol8, asambleazaCapitol10
} from '../../lib/asambleazaPlan';
import { createClient } from '@/lib/supabase';


import { ACCENT, CHAPTERS } from './shared';
import { MenuTable } from './Tables';
import { ph } from './styles';


export function AIGenerator({ chapterId, chapterTitle, state, rez }: { chapterId: number; chapterTitle: string; state: any; rez: any; }) {
  const [generatedText, setGeneratedText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiActions, setAiActions] = useState<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("ai_actions_remaining");
    if (saved !== null) {
      setAiActions(parseInt(saved, 10));
    } else {
      setAiActions(10);
      localStorage.setItem("ai_actions_remaining", "10");
    }
  }, []);

  const handleGenerate = async () => {
    if (aiActions === null || aiActions <= 0) return;
    setIsGenerating(true);
    try {
      const response = await fetch('/api/genereaza-capitol', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capitol_nr: chapterId, state, rez })
      });
      if (response.ok) {
        const data = await response.json();
        setGeneratedText(data.text);
        const newActions = aiActions - 1;
        setAiActions(newActions);
        localStorage.setItem("ai_actions_remaining", newActions.toString());
      } else {
        const err = await response.json();
        alert(err.error || "A apărut o eroare la generare.");
      }
    } catch (error) {
      alert("A apărut o eroare de rețea.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div style={{ ...ph.wrap, padding: '24px', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={ph.title}>{chapterId}. {chapterTitle}</h2>
        <p style={ph.sub}>Generare AI</p>
      </div>
      
      {!generatedText ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <p style={ph.desc}>Acest capitol poate fi generat cu ajutorul AI, pe baza datelor din simulare.</p>
          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <button 
              onClick={handleGenerate} 
              disabled={isGenerating || (aiActions !== null && aiActions <= 0)}
              style={{
                backgroundColor: ACCENT, color: 'white', border: 'none', borderRadius: 8,
                padding: '12px 24px', fontSize: '1rem', fontWeight: 600, cursor: (isGenerating || (aiActions !== null && aiActions <= 0)) ? 'not-allowed' : 'pointer',
                opacity: (isGenerating || (aiActions !== null && aiActions <= 0)) ? 0.7 : 1,
                display: 'flex', alignItems: 'center', gap: 8
              }}
            >
              {isGenerating ? (
                <>
                  <span className="spinner" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  Se generează...
                </>
              ) : (aiActions !== null && aiActions <= 0) ? (
                "Acțiuni epuizate"
              ) : (
                "✨ Generează cu AI"
              )}
            </button>
            {aiActions !== null && (
              <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
                {aiActions} acțiuni AI rămase
              </span>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 400 }}>
          <textarea 
            value={generatedText}
            onChange={(e) => setGeneratedText(e.target.value)}
            style={{
              flex: 1, minHeight: 300, padding: 16, borderRadius: 8, border: '1px solid #e5e7eb',
              fontSize: '0.9rem', lineHeight: 1.6, color: '#374151', fontFamily: 'inherit',
              resize: 'vertical', width: '100%', boxSizing: 'border-box'
            }}
          />
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 16, alignItems: 'center' }}>
            {aiActions !== null && (
              <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
                {aiActions} acțiuni AI rămase
              </span>
            )}
            <button 
              onClick={handleGenerate} 
              disabled={isGenerating || (aiActions !== null && aiActions <= 0)}
              style={{
                backgroundColor: 'transparent', color: '#6b7280', border: '1px solid #e5e7eb', borderRadius: 8,
                padding: '8px 16px', fontSize: '0.875rem', fontWeight: 500, cursor: (isGenerating || (aiActions !== null && aiActions <= 0)) ? 'not-allowed' : 'pointer',
                opacity: (isGenerating || (aiActions !== null && aiActions <= 0)) ? 0.7 : 1,
                display: 'flex', alignItems: 'center', gap: 8
              }}
            >
              {isGenerating ? "Se generează..." : "Regenerează"}
            </button>
          </div>
        </div>
      )}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Placeholder chapter (chapters 1–6, 8–10)
// ---------------------------------------------------------------------------

export function ChapterPlaceholder({
  chapter, state, rez
}: {
  chapter: typeof CHAPTERS[number];
  state?: any;
  rez?: any;
}) {
  return <AIGenerator chapterId={chapter.id} chapterTitle={chapter.title} state={state} rez={rez} />;
}

// ---------------------------------------------------------------------------
// MenuTable
// ---------------------------------------------------------------------------

