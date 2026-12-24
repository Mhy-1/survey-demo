import { answersToKeep } from '../domain/logic'
import type { Answer, Answers, Content, Lang, Response, Survey, Workspace } from '../domain/model'
import { comments, howWeWork } from './how-we-work'
import { deliveryComments, deliveryFeedback, firstWeek, firstWeekTips } from './other-surveys'
import { pick, seededRandom } from './random'

const DAY = 24 * 60 * 60 * 1000

type Batch = { version: number; content: Content; from: string; days: number; count: number }
type Respond = (random: () => number, batch: Batch, comment: () => string) => Answers

const single = (option: string): Answer => ({ type: 'single', option })
const scale = (value: number): Answer => ({ type: 'scale', value })
const yesno = (value: boolean): Answer => ({ type: 'yesno', value })

function respond(batches: readonly Batch[], seed: number, pool: typeof comments, answer: Respond) {
  const random = seededRandom(seed)
  const unused: Record<Lang, string[]> = { en: [...pool.en], ar: [...pool.ar] }
  let sequence = 0

  return batches.flatMap((batch) => {
    const start = Date.parse(batch.from)
    const times = Array.from(
      { length: batch.count },
      () => start + random() ** 1.6 * batch.days * DAY,
    )
    return times
      .toSorted((a, b) => a - b)
      .map((time): Response => {
        const lang: Lang = random() < 0.55 ? 'en' : 'ar'
        const answers = answer(random, batch, () => unused[lang].shift() ?? '')
        sequence += 1
        return {
          id: `r${String(sequence).padStart(3, '0')}`,
          version: batch.version,
          submittedAt: new Date(time).toISOString(),
          lang,
          answers: answersToKeep(batch.content.questions, answers),
        }
      })
  })
}

const workAnswers: Respond = (random, { version }, comment) => {
  const maybe = (rate: number, answer: () => Answer) => (random() < rate ? answer() : undefined)
  const place = pick(random, [
    ['office', 34],
    ['mix', 38],
    ['home', 20],
    ['client', version === 1 ? 0 : 13],
  ])
  const mood = { office: 0.5, mix: 0.72, home: 0.8, client: 0.36 }[place]
  const position = Math.min(1, Math.max(0, mood + (random() + random() - 1) * 0.48))

  const answers: Record<string, Answer | undefined> = {
    team: single(
      pick(random, [
        ['design', 16],
        ['operations', 34],
        ['support', 24],
        ['engineering', 26],
      ]),
    ),
    place: single(place),
    commute: maybe(0.94, () =>
      single(
        pick(random, [
          ['short', 40],
          ['medium', 42],
          ['long', 18],
        ]),
      ),
    ),
    fit: scale(version === 3 ? Math.round(position * 10) : 1 + Math.round(position * 4)),
    help: maybe(0.86, () => ({
      type: 'multiple',
      options: (
        [
          ['quiet', place === 'home' ? 0.15 : 0.55],
          ['meetings', 0.52],
          ['equipment', place === 'office' ? 0.28 : 0.5],
          ['hours', 0.44],
        ] as const
      ).flatMap(([id, rate]) => (random() < rate ? [id] : [])),
    })),
    recommend:
      version === 3 ? maybe(0.9, () => yesno(random() < 0.35 + position * 0.6)) : undefined,
    change: maybe(0.3, () => ({ type: 'text', text: comment() })),
    parking: version < 3 ? maybe(0.92, () => yesno(random() < 0.38)) : undefined,
  }
  return withoutGaps(answers)
}

const deliveryAnswers: Respond = (random, _batch, comment) => {
  const onTime = random() < 0.76
  const packing = pick(random, [
    [5, 40],
    [4, 28],
    [3, 16],
    [2, 10],
    [1, 6],
  ])
  return withoutGaps({
    'on-time': yesno(onTime),
    'how-late': single(
      pick(random, [
        ['same-day', 5],
        ['days', 4],
        ['longer', 2],
      ]),
    ),
    packing: scale(packing),
    damage: {
      type: 'multiple',
      options: [
        pick(random, [
          ['torn', 3],
          ['loose', 5],
          ['wet', 1],
        ]),
      ],
    },
    comment: random() < 0.2 ? { type: 'text', text: comment() } : undefined,
  })
}

const firstWeekAnswers: Respond = (random, _batch, comment) =>
  withoutGaps({
    'desk-ready': yesno(random() < 0.6),
    missing: { type: 'multiple', options: ['accounts'] },
    welcome: scale(random() < 0.7 ? 5 : 4),
    tip: random() < 0.6 ? { type: 'text', text: comment() } : undefined,
  })

function withoutGaps(answers: Record<string, Answer | undefined>): Answers {
  return Object.fromEntries(
    Object.entries(answers).flatMap(([id, answer]) => (answer ? [[id, answer]] : [])),
  )
}

const V1 = '2026-09-07T07:00:00.000Z'
const V2 = '2026-10-05T07:00:00.000Z'
const V3 = '2026-11-09T07:00:00.000Z'

function howWeWorkSurvey(): Survey {
  const responses = respond(
    [
      { version: 1, content: howWeWork.v1, from: V1, days: 20, count: 38 },
      { version: 2, content: howWeWork.v2, from: V2, days: 26, count: 44 },
      { version: 3, content: howWeWork.v3, from: V3, days: 30, count: 30 },
    ],
    7,
    comments,
    workAnswers,
  )
  return {
    id: 'how-we-work',
    versions: [
      { number: 1, publishedAt: V1, content: howWeWork.v1 },
      { number: 2, publishedAt: V2, content: howWeWork.v2 },
      { number: 3, publishedAt: V3, content: howWeWork.v3 },
    ],
    draft: { basedOn: 3, content: howWeWork.draft },
    responses,
  }
}

type SingleVersion = {
  id: string
  content: Content
  from: string
  count: number
  seed: number
  pool: typeof comments
  answer: Respond
}

function singleVersion({ id, content, from, count, seed, pool, answer }: SingleVersion): Survey {
  return {
    id,
    versions: [{ number: 1, publishedAt: from, content }],
    draft: null,
    responses: respond([{ version: 1, content, from, days: 24, count }], seed, pool, answer),
  }
}

/** Invented people at an invented company. Built from a fixed seed, so it never varies. */
export function sampleWorkspace(): Workspace {
  return {
    surveys: [
      howWeWorkSurvey(),
      singleVersion({
        id: 'delivery-feedback',
        content: deliveryFeedback,
        from: '2026-11-15T07:00:00.000Z',
        count: 46,
        seed: 21,
        pool: deliveryComments,
        answer: deliveryAnswers,
      }),
      singleVersion({
        id: 'first-week',
        content: firstWeek,
        from: '2026-12-01T07:00:00.000Z',
        count: 4,
        seed: 11,
        pool: firstWeekTips,
        answer: firstWeekAnswers,
      }),
    ],
  }
}
