'use client'

/**
 * useOwnedCollection — wraps useCollection and filters items by ownerId.
 *
 * SOLID — Single Responsibility:
 *   This hook owns ONLY the owner-based filtering. It delegates data
 *   loading to useCollection and identity to useAuth.
 *
 * Usage:
 *   const { items, create, update, remove } = useOwnedCollection<Client>(repos.clients)
 *
 * The hook automatically:
 *   - Filters items to only those where `ownerId === currentUser.id`
 *   - Stamps `ownerId` on newly created records
 *   - Returns the same interface as useCollection
 */

import { useMemo, useCallback } from 'react'
import { useCollection } from '@/hooks/use-repository'
import { useAuth } from '@/lib/auth-store'
import type { Entity, NewEntity, Repository, ID } from '@/lib/db/repository'

export function useOwnedCollection<T extends Entity>(repo: Repository<T>) {
  const { items, loading, error, create: rawCreate, update, remove, refresh } = useCollection<T>(repo)
  const userId = useAuth((s) => s.user?.id)

  // Filter items by ownerId
  const ownedItems = useMemo(
    () => items.filter((item) => !item.ownerId || item.ownerId === userId),
    [items, userId]
  )

  // Wrap create to auto-stamp ownerId
  const create = useCallback(
    (input: NewEntity<T>) => {
      const stamped = { ...input, ownerId: userId } as NewEntity<T>
      return rawCreate(stamped)
    },
    [rawCreate, userId]
  )

  return {
    items: ownedItems,
    loading,
    error,
    create,
    update,
    remove,
    refresh,
  }
}
