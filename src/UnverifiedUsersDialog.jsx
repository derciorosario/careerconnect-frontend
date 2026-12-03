import React, { useState, useMemo } from 'react';
import { ccResendVerification } from './api/client';
import { Avatar } from './ui';

// Dialog that lets the organizer pick which unverified users should receive a
// fresh email-verification code. On success the email points the user to the
// login page's "Código de confirmação" tab with their email pre-filled.
export const UnverifiedUsersDialog = ({ users, onClose, onDone, showToast }) => {
  const unverified = useMemo(
    () => (users || []).filter((u) => !u.emailVerified && u.role !== 'organizer'),
    [users]
  );
  const [selected, setSelected] = useState(() => new Set(unverified.map((u) => u.id)));
  const [sending, setSending] = useState(false);

  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const toggleAll = () => setSelected((prev) =>
    prev.size === unverified.length ? new Set() : new Set(unverified.map((u) => u.id))
  );

  const handleSend = async () => {
    if (selected.size === 0) return;
    setSending(true);
    try {
      const resp = await ccResendVerification({ user_ids: Array.from(selected) });
      showToast(resp.data?.message || 'Códigos enviados.');
      onDone?.();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || 'Erro ao enviar códigos.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-[24px] p-4 sm:p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center gap-3 mb-1">
          <h3 className="text-[1.1rem] font-extrabold min-w-0 break-words">Enviar código de verificação</h3>
          <button onClick={onClose} className="shrink-0 w-8 h-8 rounded-full bg-surface2 text-ink flex items-center justify-center hover:bg-primary-500 hover:text-white transition">✕</button>
        </div>
        <p className="text-[.82rem] text-ink-muted mb-4">
          Selecciona os utilizadores com email não verificado. Receberão um código para confirmar o email na página de entrada, no separador «Código de confirmação».
        </p>

        {unverified.length === 0 ? (
          <p className="text-[.85rem] text-success py-4 text-center">Todos os utilizadores têm o email verificado.</p>
        ) : (
          <>
            <label className="flex items-center gap-2 text-[.82rem] font-semibold mb-3">
              <input type="checkbox" checked={selected.size === unverified.length && unverified.length > 0} onChange={toggleAll} className="w-auto" />
              Selecionar todos ({unverified.length})
            </label>
            <div className="space-y-2 mb-5 max-h-[45vh] overflow-auto">
              {unverified.map((u) => (
                <label key={u.id} className="flex items-center gap-2.5 p-2 rounded-[12px] border border-line cursor-pointer hover:bg-surface2">
                  <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} className="w-auto" />
                  <Avatar name={u.name || 'Utilizador'} photoUrl={u.photo_url} />
                  <div className="min-w-0">
                    <p className="text-[.85rem] font-semibold truncate">{u.name || '–'}</p>
                    <p className="text-[.75rem] text-ink-muted truncate">{u.email || '–'}</p>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2.5">
              <button onClick={onClose} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-surface2 text-ink">Cancelar</button>
              <button onClick={handleSend} disabled={sending || selected.size === 0} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-primary-500 text-white disabled:opacity-50">
                {sending ? 'A enviar...' : `Enviar (${selected.size})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UnverifiedUsersDialog;