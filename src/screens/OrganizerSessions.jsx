import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { ccGetSessions, ccCreateSession, ccUpdateSession, ccDeleteSession, ccGetAllUsers } from '../api/client';
import { Card } from '../ui';

const toDate = (value) => (value ? new Date(value) : null);
const toIsoOrNull = (date) => (date instanceof Date && !Number.isNaN(date.getTime()) ? date.toISOString() : null);

export const OrganizerSessions = ({ showToast }) => {
  const [sessions, setSessions] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    type: 'masterclass',
    order: 0,
    challenge: '',
    starts_at: '',
    mentor_ids: [],
  });

  useEffect(() => {
    loadSessions();
    loadMentors();
  }, []);

  const loadSessions = async () => {
    try {
      const resp = await ccGetSessions({});
      setSessions(resp.data?.sessions || []);
    } catch (err) {
      console.error('Failed to load sessions:', err);
      showToast('Erro ao carregar sessões.');
    }
  };

  const loadMentors = async () => {
    try {
      const resp = await ccGetAllUsers();
      const allUsers = resp.data?.users || [];
      setMentors(allUsers.filter((u) => u.role === 'mentor'));
    } catch (err) {
      console.error('Failed to load mentors:', err);
    }
  };

  const toggleMentor = (mentorId) => setFormData((p) => {
    const cur = p.mentor_ids || [];
    return { ...p, mentor_ids: cur.includes(mentorId) ? cur.filter((x) => x !== mentorId) : [...cur, mentorId] };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        order: Number(formData.order),
        starts_at: toIsoOrNull(formData.starts_at),
        mentor_ids: formData.type === 'masterclass' ? (formData.mentor_ids || []) : [],
      };
      if (editingSession) {
        await ccUpdateSession(editingSession.id, payload);
        showToast('Sessão atualizada.');
      } else {
        await ccCreateSession(payload);
        showToast('Sessão criada.');
      }
      setShowForm(false);
      setEditingSession(null);
      setFormData({ title: '', type: 'masterclass', order: 0, challenge: '', starts_at: '', mentor_ids: [] });
      loadSessions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Erro ao guardar sessão.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (session) => {
    setEditingSession(session);
    setFormData({
      title: session.title,
      type: session.type,
      order: session.order,
      challenge: session.challenge || '',
      starts_at: toDate(session.starts_at),
      mentor_ids: (session.mentorProfiles || []).map((mp) => mp.user?.id).filter(Boolean),
    });
    setShowForm(true);
  };

  const handleDelete = async (session) => {
    if (!window.confirm(`Remover sessão "${session.title}"?`)) return;
    try {
      await ccDeleteSession(session.id);
      showToast('Sessão removida.');
      loadSessions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Erro ao remover sessão.');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingSession(null);
    setFormData({ title: '', type: 'masterclass', order: 0, challenge: '', starts_at: '', mentor_ids: [] });
  };

  const typeLabels = {
    masterclass: 'Masterclass',
    break: 'Intervalo',
    coffee: 'Coffee Break',
  };

  return (
    <>
      <Card>
        <div className="flex items-center justify-between mb-3.5">
          <b>Sessões</b>
          <button onClick={() => { setShowForm(true); setEditingSession(null); setFormData({ title: '', type: 'masterclass', order: 0, challenge: '', starts_at: '', mentor_ids: [] }); }} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-primary-500 text-white">
            + Nova Sessão
          </button>
        </div>
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-3 mb-4 p-4 bg-surface rounded-[14px] border border-line">
            <div>
              <label className="block text-[.85rem] font-semibold mb-1.5">Título</label>
              <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full text-base bg-surface border-2 border-line rounded-[14px] px-3.5 py-3 focus:border-primary-500 focus:outline-none" required maxLength={200} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[.85rem] font-semibold mb-1.5">Tipo</label>
                <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full text-base bg-surface border-2 border-line rounded-[14px] px-3.5 py-3 focus:border-primary-500 focus:outline-none">
                  <option value="masterclass">Masterclass</option>
                  <option value="break">Intervalo</option>
                  <option value="coffee">Coffee Break</option>
                </select>
              </div>
              <div>
                <label className="block text-[.85rem] font-semibold mb-1.5">Ordem</label>
                <input type="number" min="0" value={formData.order} onChange={(e) => setFormData({ ...formData, order: e.target.value })} className="w-full text-base bg-surface border-2 border-line rounded-[14px] px-3.5 py-3 focus:border-primary-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-[.85rem] font-semibold mb-1.5">Início</label>
                <DatePicker
                  selected={toDate(formData.starts_at)}
                  onChange={(date) => setFormData({ ...formData, starts_at: date })}
                  showTimeSelect
                  timeIntervals={15}
                  dateFormat="dd/MM/yyyy HH:mm"
                  timeFormat="HH:mm"
                  placeholderText="Data e hora"
                  className="w-full text-base text-white bg-surface border-2 border-line rounded-[14px] px-3.5 py-3 focus:border-primary-500 focus:outline-none"
                  wrapperClassName="w-full"
                />
              </div>
            </div>
            <div>
              <label className="block text-[.85rem] font-semibold mb-1.5">Desafio / Descrição</label>
              <textarea value={formData.challenge} onChange={(e) => setFormData({ ...formData, challenge: e.target.value })} rows="3" className="w-full text-base bg-surface border-2 border-line rounded-[14px] px-3.5 py-3 focus:border-primary-500 focus:outline-none" maxLength={1000} />
            </div>
            {formData.type === 'masterclass' && (
              <div>
                <label className="block text-[.85rem] font-semibold mb-1.5">Mentores</label>
                <div className="flex flex-wrap gap-2">
                  {mentors.map((m) => {
                    const active = (formData.mentor_ids || []).includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMentor(m.id)}
                        className={`rounded-full border px-3 py-1.5 text-[.82rem] font-medium transition ${active ? 'bg-primary-500 border-primary-500 text-white' : 'border-line text-ink bg-surface'}`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex gap-2.5 justify-end mt-2">
              <button type="button" onClick={handleCancel} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-surface2 text-ink">Cancelar</button>
              <button type="submit" disabled={loading} className="rounded-full font-bold text-[.82rem] h-10 px-4 bg-primary-500 text-white disabled:opacity-50">
                {loading ? 'A guardar...' : editingSession ? 'Atualizar' : 'Criar'}
              </button>
            </div>
          </form>
        )}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-[.88rem] border-collapse">
            <thead>
              <tr>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">ID</th>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Título</th>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Tipo</th>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Ordem</th>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Início</th>
                <th className="text-left text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Mentor</th>
                <th className="text-right text-[.76rem] uppercase tracking-wide text-ink-muted font-semibold py-[11px] px-2 border-b border-line">Ações</th>
              </tr>
            </thead>
            <tbody>
              {sessions.length > 0 ? (
                sessions.map((session) => (
                  <tr key={session.id} className="border-b border-line last:border-0">
                    <td className="py-[11px] px-2 font-mono text-[.76rem] text-ink-muted">{session.id.slice(0, 8)}</td>
                    <td className="py-[11px] px-2"><b>{session.title}</b></td>
                    <td className="py-[11px] px-2">
                      <span className="rounded-full px-2 py-0.5 text-[.68rem] font-semibold bg-primary-100 text-primary-700">
                        {typeLabels[session.type] || session.type}
                      </span>
                    </td>
                    <td className="py-[11px] px-2">{session.order}</td>
                    <td className="py-[11px] px-2 text-[.82rem] text-ink-muted">{session.starts_at ? new Date(session.starts_at).toLocaleString('pt-PT') : '–'}</td>
                    <td className="py-[11px] px-2 text-[.82rem]">{(session.mentorProfiles || []).map(mp => mp.user?.name).filter(Boolean).join(', ') || '–'}</td>
                    <td className="py-[11px] px-2 text-right">
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => handleEdit(session)} className="rounded-full font-bold text-[.72rem] h-[30px] px-3 bg-primary-500 text-white">Editar</button>
                        <button onClick={() => handleDelete(session)} className="rounded-full font-bold text-[.72rem] h-[30px] px-3 bg-red-500 text-white">Remover</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="7" className="py-3 text-center text-ink-muted text-[.85rem]">Sem sessões criadas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="md:hidden space-y-2.5">
          {sessions.length > 0 ? (
            sessions.map((session) => (
              <div key={session.id} className="rounded-[14px] border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <b className="text-[.95rem] break-words min-w-0">{session.title}</b>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[.68rem] font-semibold bg-primary-100 text-primary-700">
                    {typeLabels[session.type] || session.type}
                  </span>
                </div>
                <div className="mt-1.5 text-[.78rem] text-ink-muted space-y-0.5">
                  <div>Ordem: <span className="text-ink font-semibold">{session.order}</span></div>
                  <div>Início: {session.starts_at ? new Date(session.starts_at).toLocaleString('pt-PT') : '–'}</div>
                  <div>Mentor: {(session.mentorProfiles || []).map(mp => mp.user?.name).filter(Boolean).join(', ') || '–'}</div>
                </div>
                <div className="flex gap-2 mt-2.5">
                  <button onClick={() => handleEdit(session)} className="flex-1 rounded-full font-bold text-[.76rem] h-9 bg-primary-500 text-white">Editar</button>
                  <button onClick={() => handleDelete(session)} className="flex-1 rounded-full font-bold text-[.76rem] h-9 bg-red-500 text-white">Remover</button>
                </div>
              </div>
            ))
          ) : (
            <p className="py-3 text-center text-ink-muted text-[.85rem]">Sem sessões criadas.</p>
          )}
        </div>
      </Card>
    </>
  );
};