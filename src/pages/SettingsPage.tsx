import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  CreditCard,
  GraduationCap,
  Layers,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { useSchool } from '../context/SchoolContext';
import type { PaymentMethod, UserRole } from '../types/school';

const ALL_METHODS: PaymentMethod[] = [
  'Espèces',
  'MTN Mobile Money',
  'Moov Money',
  'Virement bancaire',
  'Chèque',
  'Autre',
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    academicYears,
    setActiveAcademicYearById,
    classes,
    feeCategories,
    toggleFeeCategory,
    expenseCategories,
    setActiveSection,
  } = useSchool();

  const [tab, setTab] = useState<
    'school' | 'academic' | 'finance' | 'permissions'
  >('school');

  const [draftSchool, setDraftSchool] = useState({
    schoolName: settings.schoolName,
    slogan: settings.slogan,
    address: settings.address,
    city: settings.city,
    country: settings.country,
    phone: settings.phone,
    email: settings.email,
    website: settings.website,
    directorName: settings.directorName,
    accountantName: settings.accountantName,
  });

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(draftSchool);
  };

  const toggleMethod = (method: PaymentMethod) => {
    const exists = settings.enabledPaymentMethods.includes(method);
    const next = exists
      ? settings.enabledPaymentMethods.filter((m) => m !== method)
      : [...settings.enabledPaymentMethods, method];
    if (next.length === 0) return;
    updateSettings({ enabledPaymentMethods: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#173B63]">
          Paramètres de l’établissement
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configuration générale, année académique, modes de paiement, catégories et permissions.
        </p>
      </div>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'school', label: 'École, Logo & Coordonnées', icon: Building2 },
          { id: 'academic', label: 'Année académique, Cycles & Classes', icon: Calendar },
          { id: 'finance', label: 'Paiements, Frais & Dépenses', icon: CreditCard },
          { id: 'permissions', label: 'Permissions utilisateurs', icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-[#173B63] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'school' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Logo placeholder */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-[#173B63]">
              Logo de l’établissement
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Affiché sur les reçus officiels et les rapports imprimés.
            </p>
            <div className="mt-5 flex flex-col items-center rounded-xl border-2 border-dashed border-[#4A9FE8]/40 bg-[#EAF5FF]/50 p-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#173B63] text-white shadow-sm">
                <GraduationCap className="h-10 w-10" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#173B63]">
                {settings.schoolName}
              </p>
              <p className="text-xs text-slate-500">{settings.city}, {settings.country}</p>
              <span className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#4A9FE8]">
                Emplacement logo (démo)
              </span>
            </div>
          </div>

          {/* Informations & Coordonnées */}
          <form
            onSubmit={handleSaveSchool}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="mb-4 text-base font-semibold text-[#173B63]">
              Informations & Coordonnées
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nom de l’établissement
                </label>
                <input
                  type="text"
                  value={draftSchool.schoolName}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, schoolName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Devise / Slogan
                </label>
                <input
                  type="text"
                  value={draftSchool.slogan}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, slogan: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Adresse
                </label>
                <input
                  type="text"
                  value={draftSchool.address}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, address: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={draftSchool.city}
                    onChange={(e) =>
                      setDraftSchool({ ...draftSchool, city: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Pays
                  </label>
                  <input
                    type="text"
                    value={draftSchool.country}
                    onChange={(e) =>
                      setDraftSchool({ ...draftSchool, country: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Téléphone
                </label>
                <input
                  type="text"
                  value={draftSchool.phone}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, phone: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email officiel
                </label>
                <input
                  type="email"
                  value={draftSchool.email}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Directeur
                </label>
                <input
                  type="text"
                  value={draftSchool.directorName}
                  onChange={(e) =>
                    setDraftSchool({ ...draftSchool, directorName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Comptable principal
                </label>
                <input
                  type="text"
                  value={draftSchool.accountantName}
                  onChange={(e) =>
                    setDraftSchool({
                      ...draftSchool,
                      accountantName: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-[#4A9FE8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#388cd4]"
              >
                Enregistrer les informations
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'academic' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-[#173B63]">
              Années académiques
            </h2>
            <div className="space-y-3">
              {academicYears.map((yr) => (
                <div
                  key={yr.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#173B63]">{yr.label}</p>
                    <p className="text-xs text-slate-500">
                      Du {yr.startDate} au {yr.endDate}
                    </p>
                  </div>
                  {yr.isActive ? (
                    <Badge variant="turquoise">Année active</Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveAcademicYearById(yr.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#173B63] hover:bg-[#EAF5FF]"
                    >
                      Définir active
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-[#4A9FE8]" />
                <h2 className="text-base font-semibold text-[#173B63]">
                  Cycles et classes configurés
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('classes')}
                className="text-xs font-semibold text-[#4A9FE8] hover:underline"
              >
                Gérer dans Classes →
              </button>
            </div>
            <div className="space-y-3">
              {(['Primaire', 'Collège', 'Lycée'] as const).map((cycle) => {
                const cycleClasses = classes.filter((c) => c.cycle === cycle);
                return (
                  <div
                    key={cycle}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#173B63]">{cycle}</span>
                      <Badge variant="sky">{cycleClasses.length} classes</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {cycleClasses.map((c) => c.name).join(' • ')}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Méthodes de paiement */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-[#173B63]">
              Méthodes de paiement acceptées
            </h2>
            <div className="space-y-2.5">
              {ALL_METHODS.map((m) => {
                const enabled = settings.enabledPaymentMethods.includes(m);
                return (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50"
                  >
                    <span className="font-medium text-[#173B63]">{m}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => toggleMethod(m)}
                      className="h-4 w-4 rounded text-[#4A9FE8]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Catégories de frais */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-[#173B63]">
              Catégories de frais scolaires
            </h2>
            <div className="space-y-2.5">
              {feeCategories.map((fc) => (
                <label
                  key={fc.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm hover:bg-slate-50"
                >
                  <span className="font-medium text-[#173B63]">{fc.label}</span>
                  <input
                    type="checkbox"
                    checked={fc.enabled}
                    onChange={() => toggleFeeCategory(fc.id)}
                    className="h-4 w-4 rounded text-[#4A9FE8]"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Catégories de dépenses */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#4A9FE8]" />
              <h2 className="text-base font-semibold text-[#173B63]">
                Catégories de dépenses ({expenseCategories.length})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {expenseCategories.map((ec) => (
                <Badge key={ec} variant="navy">
                  {ec}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'permissions' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-semibold text-[#173B63]">
            Matrice des permissions par rôle (aperçu)
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Définit les modules accessibles selon le profil du personnel.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(settings.rolePermissions) as UserRole[]).map(
              (role) => (
                <div
                  key={role}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <p className="text-sm font-bold text-[#173B63]">{role}</p>
                  <ul className="mt-2.5 space-y-1.5">
                    {settings.rolePermissions[role].map((perm) => (
                      <li
                        key={perm}
                        className="flex items-center gap-2 text-xs text-slate-700"
                      >
                        <Check className="h-3.5 w-3.5 text-[#20A89A]" />
                        {perm}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
