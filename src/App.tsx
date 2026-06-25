// src/App.tsx
import React, { useState } from 'react';
import { Dashboard } from './views/Dashboard';
import { DataManagement } from './views/DataManagement';

const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'management'>('dashboard');
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Déclenché à chaque fois que la vue UI termine une action API avec succès
  const handleDataChange = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-slate-800 text-white p-4 flex gap-4 shadow-md">
        <button onClick={() => setCurrentTab('dashboard')} className={`px-4 py-2 rounded cursor-pointer ${currentTab === 'dashboard' ? 'bg-slate-700' : ''}`}>
          Tableau de Bord API
        </button>
        <button onClick={() => setCurrentTab('management')} className={`px-4 py-2 rounded cursor-pointer ${currentTab === 'management' ? 'bg-slate-700' : ''}`}>
          Gestion & Actions API
        </button>
      </nav>

      <main className="max-w-6xl mx-auto py-6">
        {currentTab === 'dashboard' ? (
          <Dashboard key={refreshKey} />
        ) : (
          <DataManagement onActionComplete={handleDataChange} />
        )}
      </main>
    </div>
  );
};

export default App;