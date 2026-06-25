// src/views/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { fetchDolibarrModulesData, type DolibarrData } from '../services/dolibarrApi';
import { initSQLiteDatabase, type SQLiteConnection } from '../database/sqliteConfig';

export const Dashboard: React.FC = () => {
  const [apiData, setApiData] = useState<DolibarrData | null>(null);
  const [sqliteStatus, setSqliteStatus] = useState<SQLiteConnection | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchDolibarrModulesData();
        setApiData(data);
        
        // Initialisation de la structure SQLite (Critère 3)
        const dbStatus = await initSQLiteDatabase();
        setSqliteStatus(dbStatus);
      } catch (error) {
        console.error("Erreur de chargement", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <div className="p-6">Chargement des données de l'API...</div>;

  return (
    <div className="p-6 space-y-6">
      {/* En-tête Statut SQLite (Critère 3) */}
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded shadow-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-yellow-800">3. Statut BDD : SQLite</h3>
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-yellow-200 text-yellow-800">
            {sqliteStatus?.status === 'pending' ? 'En attente d\'implémentation' : 'Inactif'}
          </span>
        </div>
        <p className="text-sm text-yellow-700 mt-1">Base ciblée : {sqliteStatus?.databaseName}. Les fonctionnalités de requêtes locales restent à définir.</p>
      </div>

      <h1 className="text-2xl font-bold text-gray-800">Visualisation des Modules Dolibarr (via API)</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Module Produit */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-3">📦 Module : Produits</h2>
          <ul className="space-y-2">
            {apiData?.products.map(p => (
              <li key={p.id} className="text-sm text-gray-600 flex justify-between bg-gray-50 p-2 rounded">
                <span><strong>{p.ref}</strong> - {p.label}</span>
                <span className="font-semibold text-blue-600">{p.price} €</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Module Entrepot */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-3">🏢 Module : Entrepôts</h2>
          <ul className="space-y-2">
            {apiData?.warehouses.map(w => (
              <li key={w.id} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                <strong>{w.label}</strong> <span className="text-xs text-gray-400">({w.location})</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Module Congé */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-3">📅 Module : Congés (GRH)</h2>
          <ul className="space-y-2">
            {apiData?.holidays.map(l => (
              <li key={l.id} className="text-sm text-gray-600 flex justify-between bg-gray-50 p-2 rounded items-center">
                <span>{l.user} - <em className="text-xs">{l.type}</em> ({l.duration} j)</span>
                <span className="px-2 py-0.5 text-xs rounded bg-green-100 text-green-800">{l.status}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Module Note de frais */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-700 border-b pb-2 mb-3">💳 Module : Notes de Frais</h2>
          <ul className="space-y-2">
            {apiData?.expenseReports.map(e => (
              <li key={e.id} className="text-sm text-gray-600 flex justify-between bg-gray-50 p-2 rounded items-center">
                <span>{e.user}</span>
                <div className="text-right">
                  <span className="block font-medium text-gray-800">{e.amount} €</span>
                  <span className="text-[10px] text-orange-600 bg-orange-50 px-1 rounded">{e.status}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};