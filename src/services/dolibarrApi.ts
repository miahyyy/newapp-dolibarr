// src/services/dolibarrApi.ts

// Remplacer par vos propres accès locaux
const DOLIBARR_API_URL = 'http://localhost/dolibarr-23.0.3/htdocs/api/index.php';
const DOLIBARR_API_KEY = '59147cafb53b6b1da3ea294112870b0934caecad'; // Collez votre token généré ici

export interface DolibarrData {
  products: Array<{ id: number; ref: string; label: string; price: number }>;
  warehouses: Array<{ id: number; label: string; location: string }>;
  holidays: Array<{ id: number; user: string; type: string; duration: number; status: string }>;
  expenseReports: Array<{ id: number; user: string; amount: number; status: string }>;
}

/**
 * Fonction utilitaire pour envoyer des requêtes à l'API Dolibarr
 **/
async function apiRequest(endpoint: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: any) {
  const options: RequestInit = {
    method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'DOLAPIKEY': DOLIBARR_API_KEY
    }
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(`${DOLIBARR_API_URL}${endpoint}`, options);
  if (!response.ok && response.status !== 404) {
    throw new Error(`Erreur HTTP [${method}] sur ${endpoint}: ${response.status}`);
  }
  return response.status === 204 || response.status === 404 ? null : response.json();
}

/**
 * Récupère en parallèle les données réelles des 4 sous-modules demandés
 */
export const fetchDolibarrModulesData = async (): Promise<DolibarrData> => {
  try {
    // Appels simultanés aux différents endpoints de Dolibarr v23
    const [productsRaw, warehousesRaw, holidaysRaw, expenseReportsRaw] = await Promise.all([
      apiRequest('/products?limit=10'),
      apiRequest('/warehouses?limit=10'),
      apiRequest('/holidays?limit=10'),
      apiRequest('/expensereports?limit=10')
    ]);

    // Formatage et filtrage des structures de données reçues de Dolibarr
    return {
      products: productsRaw.map((p: any) => ({
        id: p.id,
        ref: p.ref,
        label: p.label,
        price: parseFloat(p.price) || 0
      })),
      warehouses: warehousesRaw.map((w: any) => ({
        id: w.id,
        label: w.label || w.ref,
        location: w.lieu || 'Non spécifié'
      })),
      holidays: holidaysRaw.map((l: any) => ({
        id: l.id,
        user: l.user_label || `User #${l.fk_user}`,
        type: l.type_label || 'Congé',
        duration: parseFloat(l.duration_in_days) || 0,
        status: l.status_label || `Statut ${l.status}`
      })),
      expenseReports: expenseReportsRaw.map((e: any) => ({
        id: e.id,
        user: e.user_author_label || `Auteur #${e.fk_user_author}`,
        amount: parseFloat(e.total_ttc) || 0,
        status: e.status_label || `Statut ${e.status}`
      }))
    };
  } catch (error) {
    console.error("Erreur lors de la récupération des données de Dolibarr:", error);
    // En cas d'erreur réseau, on retourne des listes vides pour éviter de faire planter l'UI
    return { products: [], warehouses: [], holidays: [], expenseReports: [] };
  }
};

/**
 * 2. CRITÈRE 1 : FONCTION DE RÉINITIALISATION DES DONNÉES (Via API Dolibarr)
 * Supprime les entités une par une via les endpoints DELETE de Dolibarr
 */
export const resetDolibarrData = async (): Promise<void> => {
  // Récupération des ID actuels pour pouvoir les supprimer
  const currentData = await fetchDolibarrModulesData();

  const deletePromises: Promise<any>[] = [];

  // Suppression Produits
  currentData.products.forEach(p => deletePromises.push(apiRequest(`/products/${p.id}`, 'DELETE')));
  // Suppression Entrepôts
  currentData.warehouses.forEach(w => deletePromises.push(apiRequest(`/warehouses/${w.id}`, 'DELETE')));
  // Suppression Congés
  currentData.holidays.forEach(l => deletePromises.push(apiRequest(`/leaves/${l.id}`, 'DELETE')));
  // Suppression Notes de Frais
  currentData.expenseReports.forEach(e => deletePromises.push(apiRequest(`/expensereports/${e.id}`, 'DELETE')));

  // Attendre que toutes les suppressions API soient terminées
  await Promise.all(deletePromises);
};

/**
 * 3. CRITÈRE 2 : FONCTION D'IMPORTATION (Via API Dolibarr)
 * Envoie chaque ligne d'objet parsée vers l'API Dolibarr correspondante
 */
export const importRowToDolibarr = async (type: string, row: any): Promise<any> => {
  switch (type) {
    case 'products':
      return apiRequest('/products', 'POST', { ref: row.ref, label: row.label, price: row.price, statuts: 1 });
    case 'warehouses':
      return apiRequest('/warehouses', 'POST', { label: row.label, lieu: row.location, statuts: 1 });
    case 'leaves':
      // Modèle basique pour Dolibarr (Ajuster les clés requises selon vos contraintes d'utilisateurs locaux)
      return apiRequest('/leaves', 'POST', { fk_user: row.user || 1, type: 1, duration_in_days: row.duration, date_debut: Math.floor(Date.now() / 1000) });
    case 'expenseReports':
      return apiRequest('/expensereports', 'POST', { fk_user_author: row.user || 1, total_ttc: row.amount });
    default:
      throw new Error("Type de module inconnu");
  }
};