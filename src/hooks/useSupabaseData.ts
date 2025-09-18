import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Account, SalesData, Category } from '../types'

export const useSupabaseData = (userId?: string) => {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [salesData, setSalesData] = useState<SalesData[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setCategories(data || [])
    } catch (err) {
      console.error('Error fetching categories:', err)
      setError('Failed to fetch categories')
    }
  }

  // Fetch accounts
  const fetchAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAccounts(data || [])
    } catch (err) {
      console.error('Error fetching accounts:', err)
      setError('Failed to fetch accounts')
    }
  }

  // Fetch sales data
  const fetchSalesData = async () => {
    try {
      const { data, error } = await supabase
        .from('sales_data')
        .select('*')
        .order('date', { ascending: false })

      if (error) throw error
      setSalesData(data || [])
    } catch (err) {
      console.error('Error fetching sales data:', err)
      setError('Failed to fetch sales data')
    }
  }

  // Add account
  const addAccount = async (accountData: Omit<Account, 'id' | 'created_at'>) => {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .insert([{
          ...accountData,
          owner_id: userId
        }])
        .select()
        .single()

      if (error) throw error
      setAccounts(prev => [data, ...prev])
      return { data, error: null }
    } catch (err) {
      console.error('Error adding account:', err)
      return { data: null, error: 'Failed to add account' }
    }
  }

  // Update account
  const updateAccount = async (id: string, updates: Partial<Account>) => {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      setAccounts(prev => prev.map(acc => acc.id === id ? data : acc))
      return { data, error: null }
    } catch (err) {
      console.error('Error updating account:', err)
      return { data: null, error: 'Failed to update account' }
    }
  }

  // Delete account
  const deleteAccount = async (id: string) => {
    try {
      const { error } = await supabase
        .from('accounts')
        .delete()
        .eq('id', id)

      if (error) throw error
      setAccounts(prev => prev.filter(acc => acc.id !== id))
      setSalesData(prev => prev.filter(data => data.account_id !== id))
      return { error: null }
    } catch (err) {
      console.error('Error deleting account:', err)
      return { error: 'Failed to delete account' }
    }
  }

  // Add category
  const addCategory = async (categoryData: Omit<Category, 'id' | 'created_at'>) => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert([{
          ...categoryData,
          created_by: userId
        }])
        .select()
        .single()

      if (error) throw error
      setCategories(prev => [data, ...prev])
      return { data, error: null }
    } catch (err) {
      console.error('Error adding category:', err)
      return { data: null, error: 'Failed to add category' }
    }
  }

  // Update category
  const updateCategory = async (id: string, updates: Partial<Category>) => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      setCategories(prev => prev.map(cat => cat.id === id ? data : cat))
      return { data, error: null }
    } catch (err) {
      console.error('Error updating category:', err)
      return { data: null, error: 'Failed to update category' }
    }
  }

  // Delete category
  const deleteCategory = async (id: string) => {
    try {
      // Check if any accounts are using this category
      const { data: accountsUsingCategory } = await supabase
        .from('accounts')
        .select('id')
        .eq('category_id', id)

      if (accountsUsingCategory && accountsUsingCategory.length > 0) {
        return { error: `Cannot delete category. ${accountsUsingCategory.length} account(s) are using this category.` }
      }

      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)

      if (error) throw error
      setCategories(prev => prev.filter(cat => cat.id !== id))
      return { error: null }
    } catch (err) {
      console.error('Error deleting category:', err)
      return { error: 'Failed to delete category' }
    }
  }

  // Upload sales data
  const uploadSalesData = async (accountId: string, data: Omit<SalesData, 'id' | 'account_id' | 'created_at'>[]) => {
    try {
      // First, delete existing data for the same dates
      const dates = data.map(item => item.date)
      await supabase
        .from('sales_data')
        .delete()
        .eq('account_id', accountId)
        .in('date', dates)

      // Insert new data
      const salesDataToInsert = data.map(item => ({
        ...item,
        account_id: accountId
      }))

      const { data: insertedData, error } = await supabase
        .from('sales_data')
        .insert(salesDataToInsert)
        .select()

      if (error) throw error

      // Update local state
      setSalesData(prev => {
        const filtered = prev.filter(existing => 
          !(existing.account_id === accountId && dates.includes(existing.date))
        )
        return [...filtered, ...insertedData]
      })

      return { data: insertedData, error: null }
    } catch (err) {
      console.error('Error uploading sales data:', err)
      return { data: null, error: 'Failed to upload sales data' }
    }
  }

  // Delete sales data
  const deleteSalesData = async (accountId: string, dateRange?: { start: string; end: string }) => {
    try {
      let query = supabase
        .from('sales_data')
        .delete()
        .eq('account_id', accountId)

      if (dateRange) {
        query = query
          .gte('date', dateRange.start)
          .lte('date', dateRange.end)
      }

      const { error } = await query

      if (error) throw error

      // Update local state
      setSalesData(prev => {
        return prev.filter(data => {
          if (data.account_id !== accountId) return true
          
          if (dateRange) {
            const dataDate = new Date(data.date)
            const startDate = new Date(dateRange.start)
            const endDate = new Date(dateRange.end)
            return dataDate < startDate || dataDate > endDate
          }
          
          return false
        })
      })

      return { error: null }
    } catch (err) {
      console.error('Error deleting sales data:', err)
      return { error: 'Failed to delete sales data' }
    }
  }

  // Initial data fetch
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true)
      setError(null)
      
      await Promise.all([
        fetchCategories(),
        fetchAccounts(),
        fetchSalesData()
      ])
      
      setLoading(false)
    }

    if (userId) {
      fetchAllData()
    }
  }, [userId])

  return {
    accounts,
    salesData,
    categories,
    loading,
    error,
    addAccount,
    updateAccount,
    deleteAccount,
    addCategory,
    updateCategory,
    deleteCategory,
    uploadSalesData,
    deleteSalesData,
    refetch: () => {
      fetchCategories()
      fetchAccounts()
      fetchSalesData()
    }
  }
}