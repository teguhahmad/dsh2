import React, { useState, useEffect } from 'react';
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import { useSupabaseData } from './hooks/useSupabaseData';
import { signOut } from './lib/supabase';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AccountManagement from './components/AccountManagement';
import DataUpload from './components/DataUpload';
import Reports from './components/Reports';
import Profile from './components/Profile';
import IncentiveRules from './components/IncentiveRules';
import IncentiveGameMap from './components/IncentiveGameMap';
import IncentiveOverview from './components/IncentiveOverview';
import TeamManagement from './components/TeamManagement';
import { Account, SalesData, Category } from './types';

function App() {
  const { user: supabaseUser, loading: authLoading } = useSupabaseAuth();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: '',
    preset: '30' // 7, 30, 90, 365, custom
  });

  const {
    accounts,
    salesData,
    categories,
    loading: dataLoading,
    error: dataError,
    addAccount,
    updateAccount,
    deleteAccount,
    addCategory,
    updateCategory,
    deleteCategory,
    uploadSalesData,
    deleteSalesData
  } = useSupabaseData(supabaseUser?.id);

  // Handle authentication state changes
  useEffect(() => {
    if (supabaseUser) {
      // Get user profile to determine role
      const fetchUserProfile = async () => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', supabaseUser.id)
          .single();

        setCurrentUser({
          id: supabaseUser.id,
          email: supabaseUser.email,
          name: profile?.full_name || supabaseUser.email,
          role: profile?.is_super_admin ? 'superadmin' : 'user',
          managed_accounts: []
        });
      };

      fetchUserProfile();
    } else {
      setCurrentUser(null);
    }
  }, [supabaseUser]);

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login if not authenticated
  if (!supabaseUser || !currentUser) {
    return <Login onLogin={setCurrentUser} />;
  }

  // Show loading while fetching data
  if (dataLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading data...</p>
        </div>
      </div>
    );
  }

  // Show error if data loading failed
  if (dataError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">⚠</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Data</h3>
          <p className="text-gray-600 mb-4">{dataError}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const generateAccountCode = () => {
    const nextNumber = accounts.length + 1;
    return `KS${nextNumber.toString().padStart(3, '0')}`;
  };

  const handleAddAccount = async (accountData: Omit<Account, 'id' | 'created_at' | 'account_code'>) => {
    const accountWithCode = {
      ...accountData,
      account_code: generateAccountCode()
    };
    
    const { error } = await addAccount(accountWithCode);
    if (error) {
      alert('Failed to add account: ' + error);
    }
  };

  const handleUpdateAccount = async (id: string, accountData: Partial<Account>) => {
    const { error } = await updateAccount(id, accountData);
    if (error) {
      alert('Failed to update account: ' + error);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (confirm('Are you sure you want to delete this account? This will also delete all associated sales data.')) {
      const { error } = await deleteAccount(id);
      if (error) {
        alert('Failed to delete account: ' + error);
      }
    }
  };

  const handleAddCategory = async (categoryData: Omit<Category, 'id' | 'created_at'>) => {
    const { error } = await addCategory(categoryData);
    if (error) {
      alert('Failed to add category: ' + error);
    }
  };

  const handleUpdateCategory = async (id: string, categoryData: Partial<Category>) => {
    const { error } = await updateCategory(id, categoryData);
    if (error) {
      alert('Failed to update category: ' + error);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const { error } = await deleteCategory(id);
    if (error) {
      alert(error);
    }
  };

  const handleUploadData = async (
    accountId: string, 
    data: Omit<SalesData, 'id' | 'account_id' | 'created_at'>[]
  ) => {
    const { error } = await uploadSalesData(accountId, data);
    if (error) {
      alert('Failed to upload data: ' + error);
    }
  };

  const handleDeleteSalesData = async (accountId: string, dateRange?: { start: string; end: string }) => {
    if (confirm('Are you sure you want to delete this sales data? This action cannot be undone.')) {
      const { error } = await deleteSalesData(accountId, dateRange);
      if (error) {
        alert('Failed to delete sales data: ' + error);
      }
    }
  };

  const handleLogin = (user: any) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      console.error('Logout error:', error);
    }
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  // Sample incentive rules data
  const [incentiveRules, setIncentiveRules] = useState([
    {
      id: '1',
      name: 'Standard Commission (5% - 7.99%)',
      description: 'Incentive rules for accounts with commission rates between 5% and 7.99%',
      min_commission_threshold: 50000,
      commission_rate_min: 5,
      commission_rate_max: 7.99,
      base_revenue_threshold: 80000000,
      tiers: [
        { id: '1-1', revenue_threshold: 80000000, incentive_rate: 0.4, created_at: new Date().toISOString() },
        { id: '1-2', revenue_threshold: 90000000, incentive_rate: 0.6, created_at: new Date().toISOString() },
        { id: '1-3', revenue_threshold: 100000000, incentive_rate: 0.8, created_at: new Date().toISOString() },
        { id: '1-4', revenue_threshold: 110000000, incentive_rate: 1.0, created_at: new Date().toISOString() },
        { id: '1-5', revenue_threshold: 120000000, incentive_rate: 1.2, created_at: new Date().toISOString() },
        { id: '1-6', revenue_threshold: 130000000, incentive_rate: 1.5, created_at: new Date().toISOString() },
      ],
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ]);


  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard accounts={accounts} salesData={salesData} dateFilter={dateFilter} onDateFilterChange={setDateFilter} />;
      case 'accounts':
        return (
          <AccountManagement
            accounts={accounts}
            categories={categories}
            onAddAccount={handleAddAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        );
      case 'upload':
        return (
          <DataUpload 
            accounts={accounts} 
            salesData={salesData}
            categories={categories} 
            onUploadData={handleUploadData}
            onDeleteSalesData={handleDeleteSalesData}
          />
        );
      case 'reports':
        return <Reports accounts={accounts} salesData={salesData} categories={categories} dateFilter={dateFilter} onDateFilterChange={setDateFilter} />;
      case 'incentives':
        return <IncentiveRules />;
      case 'incentive-game':
        return <IncentiveGameMap accounts={accounts} salesData={salesData} incentiveRules={incentiveRules} currentUser={currentUser} />;
      case 'incentive-overview':
        return <IncentiveOverview accounts={accounts} salesData={salesData} incentiveRules={incentiveRules} currentUser={currentUser} />;
      case 'team':
        return <TeamManagement accounts={accounts} currentUser={currentUser} />;
      case 'profile':
        return <Profile currentUser={currentUser} />;
      case 'logout':
        handleLogout();
        return null;
      default:
        return <Dashboard accounts={accounts} salesData={salesData} dateFilter={dateFilter} onDateFilterChange={setDateFilter} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} currentUser={currentUser} />
      <main className="flex-1 p-8 overflow-auto">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;