import React, { useState } from 'react';
import { Plus, Shield, UserCheck, UserX } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useSchool } from '../context/SchoolContext';
import type { UserRole } from '../types/school';

const ROLES: UserRole[] = [
  'Directeur',
  'Comptable',
  'Secrétaire',
  'Enseignant',
  'Administrateur technique',
];

export const UsersPage: React.FC = () => {
  const { users, addUser, updateUser } = useSchool();
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Comptable');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    addUser({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim() || `${username.trim().toLowerCase()}@ecoledemo.bj`,
      role,
      status: 'Actif',
    });
    setAddOpen(false);
    setName('');
    setUsername('');
    setEmail('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
            Utilisateurs & Rôles
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gestion démonstrative des comptes du personnel et attribution des rôles (sans authentification serveur).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A9FE8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#388cd4]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un utilisateur
        </button>
      </div>

      {/* Répartition des rôles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ROLES.map((r) => {
          const count = users.filter((u) => u.role === r).length;
          return (
            <div
              key={r}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
            >
              <p className="text-xs font-medium text-slate-500">{r}</p>
              <p className="mt-1 text-xl font-bold text-[#173B63]">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Liste des utilisateurs */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Nom complet</th>
                <th className="px-4 py-3.5">Identifiant</th>
                <th className="px-4 py-3.5">Rôle</th>
                <th className="px-4 py-3.5">Statut du compte</th>
                <th className="px-4 py-3.5">Dernière activité</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#EAF5FF]/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#173B63]">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    @{u.username}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) =>
                        updateUser(u.id, { role: e.target.value as UserRole })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#173B63]"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={u.status === 'Actif' ? 'turquoise' : 'slate'}
                    >
                      {u.status === 'Actif' ? (
                        <UserCheck className="h-3 w-3" />
                      ) : (
                        <UserX className="h-3 w-3" />
                      )}
                      {u.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {u.lastActivity}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        updateUser(u.id, {
                          status: u.status === 'Actif' ? 'Inactif' : 'Actif',
                        })
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-[#173B63] hover:bg-slate-50"
                    >
                      {u.status === 'Actif' ? 'Désactiver' : 'Activer'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ajouter Utilisateur */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Créer un compte utilisateur (Démo)"
        subtitle="Attribution d’un rôle pour le personnel de l’établissement"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nom complet *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Judith Agossa"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nom d’utilisateur *
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex : j.agossa"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Rôle attribué *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email professionnel
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="j.agossa@ecoledemo.bj"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#EAF5FF] p-3 text-xs text-[#173B63]">
            <Shield className="h-4 w-4 shrink-0 text-[#4A9FE8]" />
            Aucun mot de passe réel n’est stocké dans ce prototype visuel.
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4A9FE8] px-4 py-2 text-sm font-semibold text-white"
            >
              Créer l’utilisateur
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
