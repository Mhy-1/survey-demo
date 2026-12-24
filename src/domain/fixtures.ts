import { pick } from '../sample/random'
import { addQuestion, changeType, moveQuestion, removeQuestion, replaceQuestion } from './edit'
import { answersToKeep } from './logic'
import type {
  Answer,
  Answers,
  ChoiceQuestion,
  Content,
  Question,
  ScaleQuestion,
  Survey,
  Text,
} from './model'

/** Small builders shared by the domain tests. */

export const words = (value: string): Text => ({ en: value, ar: '' })

const base = { required: false, showIf: null, meaning: 1 } as const

export function choice(
  id: string,
  options: readonly string[],
  more: Partial<ChoiceQuestion> = {},
): ChoiceQuestion {
  return {
    ...base,
    id,
    type: 'single',
    title: words(id),
    options: options.map((option) => ({ id: option, label: words(option) })),
    ...more,
  }
}

export function scale(
  id: string,
  min: number,
  max: number,
  more: Partial<ScaleQuestion> = {},
): ScaleQuestion {
  return {
    ...base,
    id,
    type: 'scale',
    title: words(id),
    min,
    max,
    lowLabel: words(''),
    highLabel: words(''),
    ...more,
  }
}

export function yesno(id: string, more: Partial<Question> = {}): Question {
  return { ...base, ...more, id, type: 'yesno', title: more.title ?? words(id) }
}

export function text(id: string, more: Partial<Question> = {}): Question {
  return { ...base, ...more, id, type: 'text', title: more.title ?? words(id) }
}

export function content(...questions: Question[]): Content {
  return { title: words('Survey'), intro: words(''), questions }
}

/** When fixture version 1, 2, 3 and so on went live. */
export const publishedAt = (version: number) => `2026-0${version}-01T00:00:00.000Z`

/** One version per content, no responses yet. */
export function survey(...contents: Content[]): Survey {
  return {
    id: 'survey',
    versions: contents.map((item, index) => ({
      number: index + 1,
      publishedAt: publishedAt(index + 1),
      content: item,
    })),
    draft: null,
    responses: [],
  }
}

/** A random but reproducible author. Every call makes one edit of any kind the editor allows. */
export function randomEditor(random: () => number): (current: Content) => Content {
  let id = 0
  const newId = () => `new-${id++}`

  return (current) => {
    const question = current.questions[Math.floor(random() * current.questions.length)]
    if (!question) return current
    const change = (next: Partial<Question>) =>
      replaceQuestion(current, { ...question, ...next } as Question)
    return pick(random, [
      [() => change({ title: words(newId()) }), 2],
      [() => change({ required: !question.required }), 1],
      [() => change({ meaning: question.meaning + 1 }), 1],
      [() => change({ showIf: null }), 1],
      [() => moveQuestion(current, question.id, random() < 0.5 ? -1 : 1), 1],
      [() => removeQuestion(current, question.id), 1],
      [() => replaceQuestion(current, changeType(question, 'scale', newId)), 1],
      [
        () =>
          question.type === 'scale'
            ? replaceQuestion(current, { ...question, min: 0, max: random() < 0.5 ? 5 : 10 })
            : addQuestion(current, newId()),
        1,
      ],
      [
        () =>
          'options' in question
            ? replaceQuestion(current, {
                ...question,
                options: [
                  ...question.options.slice(random() < 0.5 ? 1 : 0),
                  { id: newId(), label: words(newId()) },
                ],
              })
            : current,
        3,
      ],
    ])()
  }
}

/** Answers of a random respondent, who leaves about one question in six blank. */
export function randomAnswers(random: () => number, questions: readonly Question[]): Answers {
  const answer = (question: Question): Answer => {
    switch (question.type) {
      case 'single':
        return {
          type: 'single',
          option: pick(
            random,
            question.options.map(({ id }) => [id, 1]),
          ),
        }
      case 'multiple':
        return {
          type: 'multiple',
          options: question.options.filter(() => random() < 0.5).map(({ id }) => id),
        }
      case 'scale':
        return {
          type: 'scale',
          value: question.min + Math.floor(random() * (question.max - question.min + 1)),
        }
      case 'yesno':
        return { type: 'yesno', value: random() < 0.5 }
      case 'text':
        return { type: 'text', text: 'Something' }
    }
  }
  return answersToKeep(
    questions,
    Object.fromEntries(
      questions.flatMap((question) =>
        random() < 0.84 ? [[question.id, answer(question)] as const] : [],
      ),
    ),
  )
}
