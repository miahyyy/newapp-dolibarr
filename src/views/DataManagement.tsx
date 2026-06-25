// src/views/DataManagement.tsx
import React, { useState } from 'react';
import { resetDolibarrData, importRowToDolibarr } from '../services/dolibarrApi';

interface DataManagementProps {
  onActionComplete: () => void;
}

export const DataManagement: React.FC<DataManagementProps> = ({ onActionComplete }) => {
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedModule, setSelectedModule] = useState<string>('products');

  // UI déclenche l'action de réinitialisation via l'API Dolibarr
  const handleReset = async () => {
    if (!window.confirm("Voulez-vous supprimer TOUTES les données de ces modules sur Dolibarr ?")) return;
    
    setLoading(true);
    setStatusMessage("Suppression en cours sur l'API Dolibarr...");
    try {
      await resetDolibarrData();
      setStatusMessage("Réinitialisation réussie sur Dolibarr !");
      onActionComplete();
    } catch (err) {
      setStatusMessage("Erreur lors de la réinitialisation sur l'API.");
    } finally {
      setLoading(false);
    }
  };

  // UI gère le fichier et boucle sur la fonction d'envoi API
  const handleCSVImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.name.endsWith('.csv')) {
      setStatusMessage("Veuillez sélectionner un fichier .csv valide.");
      return;
    }

    setLoading(true);
    setStatusMessage("Lecture du fichier CSV...");
    const reader = new FileReader();

    reader.onload = async (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      
      if (lines.length <= 1) {
        setStatusMessage("Le fichier CSV est vide.");
        setLoading(false);
        return;
      }

      const headers = lines[0].split(/[;,]/).map(h => h.trim().toLowerCase());
      let successCount = 0;

      setStatusMessage(`Envoi des lignes vers Dolibarr...`);
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(/[;,]/).map(v => v.trim());
        if (values.length === headers.length) {
          const rowObj: any = {};
          headers.forEach((h, index) => { rowObj[h] = values[index]; });
          
          try {
            // Appel de la fonction isolée dans dolibarrApi
            await importRowToDolibarr(selectedModule, rowObj);
            successCount++;
          } catch (err) {
            console.error("Échec d'une ligne d'import", err);
          }
        }
      }

      setStatusMessage(`Import terminé : ${successCount} éléments créés sur l'API Dolibarr.`);
      setLoading(false);
      onActionComplete();
    };

    reader.readAsText(file);
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md space-y-8">
      {/* 1. Interface Reset */}
      <section className="border-b pb-6">
        <h2 className="text-xl font-bold text-red-600 mb-2">1. Réinitialisation (API Dolibarr)</h2>
        <p className="text-gray-600 mb-4">Vide à distance toutes les entrées existantes des 4 modules de votre Dolibarr.</p>
        <button 
          onClick={handleReset}
          disabled={loading}
          className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded disabled:bg-gray-400 cursor-pointer"
        >
          {loading ? 'Traitement API...' : 'Vider les modules Dolibarr'}
        </button>
      </section>

      {/* 2. Interface Import */}
      <section>
        <h2 className="text-xl font-bold text-blue-600 mb-2">2. Import de Fichier (API Dolibarr)</h2>
        <p className="text-gray-600 mb-4">Insère de nouvelles entrées directement dans la base Dolibarr.</p>
        
        <div className="space-y-4 max-w-md">
          <select 
            value={selectedModule} 
            onChange={(e) => setSelectedModule(e.target.value)}
            disabled={loading}
            className="block w-full rounded border-gray-300 bg-gray-50 p-2 border"
          >
            <option value="products">Produits (ref, label, price)</option>
            <option value="warehouses">Entrepôts (label, location)</option>
            <option value="leaves">Congés (user, duration)</option>
            <option value="expenseReports">Notes de Frais (user, amount)</option>
          </select>

          <input 
            type="file" 
            accept=".csv"
            onChange={handleCSVImport}
            disabled={loading}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
          />
        </div>
      </section>

      {statusMessage && (
        <div className="p-3 bg-gray-100 text-gray-800 text-sm font-medium rounded">
          Status : {statusMessage}
        </div>
      )}
    </div>
  );
};