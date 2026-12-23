import { loadWorkspace, updateWorkspace } from './store'

export async function listFlashcards() {
  const data = await loadWorkspace('Student')
  return data.study?.flashcards || []
}

export async function listStudyNotes() {
  const data = await loadWorkspace('Student')
  return data.study?.notes || []
}

export function addFlashcard(front, back, deck = 'General') {
  return updateWorkspace((data) => ({
    ...data,
    study: {
      ...(data.study || { flashcards: [], notes: [] }),
      flashcards: [
        ...(data.study?.flashcards || []),
        {
          id: `card-${Date.now()}`,
          deck,
          front,
          back,
          repetitions: 0,
          intervalDays: 0,
          nextReviewAt: null,
        },
      ],
    },
  }), 'Student')
}

export function reviewFlashcard(id, rating) {
  const intervals = [0, 1, 3, 7]
  return updateWorkspace((data) => ({
    ...data,
    study: {
      ...(data.study || { flashcards: [], notes: [] }),
      flashcards: (data.study?.flashcards || []).map((card) => (card.id !== id ? card : {
        ...card,
        repetitions: rating === 0 ? 0 : card.repetitions + 1,
        intervalDays: rating === 0 ? 0 : intervals[rating] * Math.max(1, card.repetitions),
        nextReviewAt: new Date(Date.now() + intervals[rating] * Math.max(1, card.repetitions) * 86400000).toISOString(),
      })),
    },
  }), 'Student')
}

export function saveTeachBack(topic, body) {
  return updateWorkspace((data) => ({
    ...data,
    study: {
      ...(data.study || { flashcards: [], notes: [] }),
      notes: [
        { id: `note-${Date.now()}`, topic, body, createdAt: new Date().toISOString(), kind: 'teach-back' },
        ...(data.study?.notes || []),
      ],
    },
  }), 'Student')
}
