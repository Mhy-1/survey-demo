import {
  findQuestion,
  type ChoiceQuestion,
  type Condition,
  type Content,
  type Lang,
  type Question,
  type QuestionType,
  type Text,
} from './model'

const EMPTY: Text = { en: '', ar: '' }

export function writeText(text: Text, lang: Lang, value: string): Text {
  return { ...text, [lang]: value }
}

export function replaceQuestion(content: Content, question: Question): Content {
  return {
    ...content,
    questions: content.questions.map((old) => (old.id === question.id ? question : old)),
  }
}

export function removeQuestion(content: Content, id: string): Content {
  return { ...content, questions: content.questions.filter((question) => question.id !== id) }
}

function swap<T>(items: readonly T[], index: number, offset: -1 | 1): readonly T[] {
  const item = items[index]
  const other = items[index + offset]
  if (item === undefined || other === undefined) return items
  return items.with(index, other).with(index + offset, item)
}

export function moveQuestion(content: Content, id: string, offset: -1 | 1): Content {
  const index = content.questions.findIndex((question) => question.id === id)
  return { ...content, questions: swap(content.questions, index, offset) }
}

export function moveOption(question: ChoiceQuestion, id: string, offset: -1 | 1): ChoiceQuestion {
  const index = question.options.findIndex((option) => option.id === id)
  return { ...question, options: swap(question.options, index, offset) }
}

/** Keeps the id, wording and condition. Options survive a switch between the two choice types. */
export function changeType(question: Question, type: QuestionType, newId: () => string): Question {
  if (question.type === type) return question
  const { id, title, required, showIf, meaning } = question
  const base = { id, title, required, showIf, meaning }
  switch (type) {
    case 'single':
    case 'multiple': {
      const blank = () => ({ id: newId(), label: EMPTY })
      return {
        ...base,
        type,
        options: 'options' in question ? question.options : [blank(), blank()],
      }
    }
    case 'scale':
      return { ...base, type, min: 1, max: 5, lowLabel: EMPTY, highLabel: EMPTY }
    case 'yesno':
    case 'text':
      return { ...base, type }
  }
}

export function addQuestion(content: Content, id: string): Content {
  const question: Question = {
    id,
    type: 'text',
    title: EMPTY,
    required: false,
    showIf: null,
    meaning: 1,
  }
  return { ...content, questions: [...content.questions, question] }
}

/** A starting condition on the given question, or null for text, which has nothing to test. */
export function conditionOn(source: Question): Condition | null {
  const questionId = source.id
  switch (source.type) {
    case 'single':
    case 'multiple':
      return {
        kind: 'choice',
        questionId,
        anyOf: source.options.slice(0, 1).map((option) => option.id),
      }
    case 'yesno':
      return { kind: 'yesno', questionId, equals: true }
    case 'scale':
      return { kind: 'scale', questionId, op: 'atMost', value: source.min }
    case 'text':
      return null
  }
}

/** Puts one question back to its live wording, position included if it had been removed. */
export function restoreQuestion(content: Content, live: Content, id: string): Content {
  const original = findQuestion(live, id)
  if (!original) return removeQuestion(content, id)
  if (findQuestion(content, id)) return replaceQuestion(content, original)

  const before = live.questions.slice(0, live.questions.indexOf(original)).map((q) => q.id)
  const position = content.questions.findLastIndex((question) => before.includes(question.id)) + 1
  return { ...content, questions: content.questions.toSpliced(position, 0, original) }
}
