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
    <div className="glass-panel rounded-3xl p-6 sm:p-7 shadow-xl relative overflow-hidden transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight flex items-center gap-1.5">
              Faction Vault Reserve
            </h2>
            <p className="text-xs text-zinc-400">Personal escrow in faction vault</p>
          </div>
        </div>

        {/* Current Balance Display or Inline Edit Form */}
        <div className="text-right">
          <div className="flex items-center justify-end gap-1 mb-0.5">
            <span className="text-[10px] text-zinc-400 uppercase font-mono tracking-wider">Vault Balance</span>
            {!isEditing && (
              <button
                onClick={() => {
                  setBalanceInput(String(summary.current_balance));
                  setIsEditing(true);
                }}
                className="text-zinc-500 hover:text-pink-400 transition-colors p-0.5"
                title="Reconcile personal faction vault balance"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveBalance} className="flex items-center gap-1 mt-1">
              <input
                type="text"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                placeholder="e.g. 8544459"
                className="w-28 px-2 py-0.5 bg-zinc-950 border border-pink-500/40 rounded-lg text-xs font-mono text-white focus:outline-none"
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
                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400"
                title="Cancel"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          ) : (
            <div className="text-base sm:text-lg font-mono font-bold text-white tabular-nums">
              {formatCurrency(summary.current_balance)}
            </div>
          )}
        </div>
      </div>

      {/* Transactions Feed */}
      <div className="mt-4 space-y-2 max-h-[170px] overflow-y-auto pr-0.5">
        {transactions.length === 0 ? (
          <p className="text-xs font-mono text-zinc-500 text-center py-5">No recent vault logs.</p>
        ) : (
          transactions.slice(0, 5).map(tx => {
            const isDeposit = tx.action_type === 'deposit';
            const { tct } = formatTornTimestamp(tx.timestamp);

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/30 border border-white/[0.05] text-xs font-mono"
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1 rounded-lg border ${isDeposit ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/15 text-rose-400 border-rose-500/20'}`}>
                    {isDeposit ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-200 capitalize">{tx.action_type}</span>
                    <span className="text-[10px] text-zinc-500 block">{tct}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-bold tabular-nums ${isDeposit ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isDeposit ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                  {tx.balance_after && (
                    <span className="text-[10px] text-zinc-500 block tabular-nums">Bal: {formatCurrency(tx.balance_after)}</span>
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
