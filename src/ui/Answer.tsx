import { useTranslation } from 'react-i18next'
import { useLang } from '../app/store'
import { readText, type Answer, type Question } from '../domain/model'
import { formatRange } from '../i18n/format'

/** An answer in the words of the version it was given to. */
export function AnswerText({ question, answer }: { question: Question; answer: Answer }) {
  const { t } = useTranslation()
  const lang = useLang()
  const labelOf = (id: string) => {
    const option =
      'options' in question && question.options.find((candidate) => candidate.id === id)
    return option ? readText(option.label, lang) : id
  }

  switch (answer.type) {
    case 'single':
      return labelOf(answer.option)
    case 'multiple':
      return answer.options.map(labelOf).join(lang === 'ar' ? '، ' : ', ')
    case 'scale':
      return question.type === 'scale'
        ? `${answer.value} (${formatRange([question.min, question.max])})`
        : String(answer.value)
    case 'yesno':
      return t(answer.value ? 'respond.yes' : 'respond.no')
    case 'text':
      return <q dir="auto">{answer.text}</q>
  }
}
