import React, { useState, useMemo, useEffect } from 'react';
import { ccSendCustomMessage } from './api/client';
import { Avatar } from './ui';

// Dialog that lets the organizer pick users and send them a custom message
// (delivered by email and WhatsApp).
export const CustomMessageDialog = ({ users, onClose, onDone, showToast }) => {
  const list = useMemo(
    () => (users || []).filter((u) => u.role !== 'organizer'),
    [users]
  );
  const [selected, setSelected] = useState(() => new Set(list.map((u) => u.id)));
  const [sending, setSending] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'mentor' | 'mentee'
  const [verifiedFilter, setVerifiedFilter] = useState('all'); // 'all' | 'verified' | 'unverified'

  const filtered = useMemo(() => list.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (verifiedFilter === 'verified' && !u.emailVerified) return false;
    if (verifiedFilter === 'unverified' && u.emailVerified) return false;
    return true;
  }), [list, roleFilter, verifiedFilter]);

  // When the filters change, drop anyone no longer in the filtered set so the
  // selection always matches what is currently visible.
  useEffect(() => {
    const visible = new Set(filtered.map((u) => u.id));
    setSelected((prev) => {
      let changed = false;
      const next = new Set();
      prev.forEach((id) => {
        if (visible.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [filtered]);

  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const toggleAll = () => setSelected((prev) =>
    prev.size === filtered.length ? new Set() : new Set(filtered.map((u) => u.id))
  );

  const handleSend = async () => {
    if (selected.size === 0) return;
    if (!message.trim()) {
      showToast('Escreva a mensagem.');
      return;
    }
    setSending(true);
    try {
      const resp = await ccSendCustomMessage({
        user_ids: Array.from(selected),
        subject,
        message,
      });
      showToast(resp.data?.message || 'Mensagem enviada.');
      onDone?.();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || 'Erro ao enviar mensagem.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-[24px] p-4 sm:p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center gap-3 mb-1">
          <h3 className="text-[1.1rem] font-extrabold min-w-0 break-words">Enviar mensagem</h3>
          <button onClick={onClose} className="shrink-0 w-8 h-8 rounded-full bg-surface2 text-ink flex items-center justify-center hover:bg-primary-500 hover:text-white transition">✕</button>
        </div>
        <p className="text-[.82rem] text-ink-muted mb-4">
          Escreve uma mensagem que será enviada por email e WhatsApp aos utilizadores selecionados.
        </p>

        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-[.78rem] font-semibold mb-1">Assunto</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Assunto da mensagem"
              className="w-full bg-surface border-2 border-line rounded-[10px] px-3 py-2 text-[.88rem] focus:border-primary-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[.78rem] font-semibold mb-1">Mensagem</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escreve a tua mensagem..."
              className="w-full bg-surface border-2 border-line rounded-[10px] px-3 py-2 text-[.88rem] focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>

        {list.length === 0 ? (
          <p className="text-[.85rem] text-ink-muted py-4 text-center">Nenhum utilizador disponível.</p>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-surface border-2 border-line rounded-[10px] px-3 py-2 text-[.82rem] focus:border-primary-500 focus:outline-none"
              >
                <option value="all">Todos os perfis</option>
                <option value="mentor">Mentores</option>
                <option value="mentee">Mentorados</option>
              </select>
              <select
                value={verifiedFilter}
                onChange={(e) => setVerifiedFilter(e.target.value)}
                className="bg-surface border-2 border-line rounded-[10px] px-3 py-2 text-[.82rem] focus:border-primary-500 focus:outline-none"
              >
                <option value="all">Todos os emails</option>
                <option value="verified">Verificados</option>
                <option value="unverified">Não verificados</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-[.82rem] font-semibold mb-3">
              <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} className="w-auto" />
              Selecionar todos ({filtered.length})
            </label>
            <div className="space-y-2 mb-5 max-h-[40vh] overflow-auto">
              {filtered.map((u) => (
                <label key={u.id} className="flex items-center gap-2.5 p-2 rounded-[12px] border border-line cursor-pointer hover:bg-surface2">
                  <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} className="w-auto" />
                  <Avatar name={u.name || 'Utilizador'} photoUrl={u.photo_url} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[.85rem] font-semibold truncate">{u.name || '–'}</p>
                    <p className="text-[.75rem] text-ink-muted truncate">{u.email || '–'}</p>
                  </div>
                  {!u.emailVerified && (
                    <span className="rounded-full px-2 py-[2px] text-[.62rem] font-bold bg-amber-500/15 text-amber-600 shrink-0">Não verificado</span>
                  )}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2.5">
              <button onClick={onClose} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-surface2 text-ink">Cancelar</button>
              <button
                onClick={handleSend}
                disabled={sending || selected.size === 0 || !message.trim()}
                className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-primary-500 text-white disabled:opacity-50"
              >
                {sending ? 'A enviar...' : `Enviar mensagem (${selected.size})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CustomMessageDialog;