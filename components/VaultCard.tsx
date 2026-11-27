'use client';

import React, { useState } from 'react';
import { VaultData, api } from '../lib/api';
import { formatCurrency, formatTornTimestamp } from '../lib/utils';
import { Shield, ArrowDownLeft, ArrowUpRight, Edit3, Check, X } from 'lucide-react';

interface VaultCardProps {
  data: VaultData | null;
  onBalanceUpdated?: () => void;
}

export function VaultCard({ data, onBalanceUpdated }: VaultCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [balanceInput, setBalanceInput] = useState('');
  const [saving, setSaving] = useState(false);

  if (!data) return null;

  const { summary, transactions } = data;

  const handleSaveBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(balanceInput.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return;

    setSaving(true);
    try {
      await api.setVaultBalance(num);
      setIsEditing(false);
      if (onBalanceUpdated) onBalanceUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error updating vault balance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#0e1422] border border-pink-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-pink-500/10 border border-pink-500/30 text-pink-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              Faction Vault Reserve
            </h2>
            <p className="text-xs text-slate-400">Personal money stored in faction vault</p>
          </div>
        </div>

        {/* Balance Display or Inline Edit Form */}
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] text-pink-400 uppercase font-mono">Current Balance</span>
            {!isEditing && (
              <button
                onClick={() => {
                  setBalanceInput(String(summary.current_balance));
                  setIsEditing(true);
                }}
                className="text-slate-500 hover:text-pink-400 transition-colors p-0.5"
                title="Adjust personal faction vault balance"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveBalance} className="flex items-center gap-1.5 mt-1">
              <input
                type="text"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                placeholder="e.g. 8544459"
                className="w-28 px-2 py-0.5 bg-slate-950 border border-pink-500/50 rounded text-xs font-mono text-white focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                disabled={saving}
                className="p-1 rounded bg-pink-600 hover:bg-pink-500 text-white"
                title="Save"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400"
                title="Cancel"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          ) : (
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(summary.current_balance)}
            </div>
          )}
        </div>
      </div>

      {/* Transactions Feed */}
      <div className="mt-4 space-y-2">
        {transactions.length === 0 ? (
          <p className="text-xs font-mono text-slate-500 text-center py-4">No recent vault transactions.</p>
        ) : (
          transactions.slice(0, 5).map(tx => {
            const isDeposit = tx.action_type === 'deposit';
            const { tct } = formatTornTimestamp(tx.timestamp);

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 font-mono text-xs"
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1 rounded ${isDeposit ? 'bg-pink-500/20 text-pink-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {isDeposit ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200 capitalize">{tx.action_type}</span>
                    <span className="text-[10px] text-slate-500 block">{tct}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-bold ${isDeposit ? 'text-pink-400' : 'text-amber-400'}`}>
                    {isDeposit ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                  {tx.balance_after && (
                    <span className="text-[10px] text-slate-500 block">Bal: {formatCurrency(tx.balance_after)}</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
