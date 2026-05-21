import { useState, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import initialData from '../data/courseMap.json'

const STORAGE_KEY = 'courseMapData'

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved)
  } catch (_) {}
  return initialData
}

function saveLocal(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function useCourseMap() {
  const [data, setData] = useState(loadData)
  const [dirty, setDirty] = useState(false)

  const mutate = useCallback((updater) => {
    setData(prev => {
      const next = updater(structuredClone(prev))
      saveLocal(next)
      return next
    })
    setDirty(true)
  }, [])

  const getProgramById = useCallback((id) => data.programs.find(p => p.id === id), [data])
  const getSectionForProgram = useCallback((programId) => {
    return data.sections.find(s => s.programIds.includes(programId))
  }, [data])

  const updateProgram = useCallback((programId, changes) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (p) Object.assign(p, changes)
      return d
    })
  }, [mutate])

  const updateLesson = useCallback((programId, lessonId, changes) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (!p) return d
      const l = p.lessons.find(x => x.id === lessonId)
      if (l) Object.assign(l, changes)
      return d
    })
  }, [mutate])

  const updateExpansion = useCallback((programId, lessonId, expansionId, changes) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (!p) return d
      const l = p.lessons.find(x => x.id === lessonId)
      if (!l) return d
      const e = l.expansions.find(x => x.id === expansionId)
      if (e) Object.assign(e, changes)
      return d
    })
  }, [mutate])

  const addLesson = useCallback((programId) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (p) {
        p.lessons.push({
          id: uuidv4(),
          name: 'New Lesson',
          addedToReview: false,
          notes: '',
          expansions: [],
        })
      }
      return d
    })
  }, [mutate])

  const deleteLesson = useCallback((programId, lessonId) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (p) p.lessons = p.lessons.filter(l => l.id !== lessonId)
      return d
    })
  }, [mutate])

  const addExpansion = useCallback((programId, lessonId) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (!p) return d
      const l = p.lessons.find(x => x.id === lessonId)
      if (l) {
        l.expansions.push({
          id: uuidv4(),
          name: 'New Expansion',
          addedToReview: false,
        })
      }
      return d
    })
  }, [mutate])

  const deleteExpansion = useCallback((programId, lessonId, expansionId) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (!p) return d
      const l = p.lessons.find(x => x.id === lessonId)
      if (l) l.expansions = l.expansions.filter(e => e.id !== expansionId)
      return d
    })
  }, [mutate])

  const reorderLessons = useCallback((programId, fromIndex, toIndex) => {
    mutate(d => {
      const p = d.programs.find(x => x.id === programId)
      if (!p) return d
      const [removed] = p.lessons.splice(fromIndex, 1)
      p.lessons.splice(toIndex, 0, removed)
      return d
    })
  }, [mutate])

  const loadFromGitHub = useCallback(async (settings) => {
    const { owner, repo, branch, filePath, token } = settings
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${branch}`
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
    })
    if (!res.ok) throw new Error(`GitHub fetch failed: ${res.status} ${res.statusText}`)
    const json = await res.json()
    const decoded = JSON.parse(atob(json.content.replace(/\n/g, '')))
    setData(decoded)
    saveLocal(decoded)
    setDirty(false)
    return json.sha
  }, [])

  const saveToGitHub = useCallback(async (settings, currentSha) => {
    const { owner, repo, branch, filePath, token } = settings
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`
    const content = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))))
    const body = {
      message: `Update course map [${new Date().toISOString()}]`,
      content,
      branch,
      ...(currentSha ? { sha: currentSha } : {}),
    }
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message || `GitHub save failed: ${res.status}`)
    }
    const result = await res.json()
    setDirty(false)
    return result.content.sha
  }, [data])

  const resetToDefault = useCallback(() => {
    setData(initialData)
    saveLocal(initialData)
    setDirty(false)
  }, [])

  return {
    data,
    dirty,
    getProgramById,
    getSectionForProgram,
    updateProgram,
    updateLesson,
    updateExpansion,
    addLesson,
    deleteLesson,
    addExpansion,
    deleteExpansion,
    reorderLessons,
    loadFromGitHub,
    saveToGitHub,
    resetToDefault,
  }
}
