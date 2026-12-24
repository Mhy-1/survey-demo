import { useParams } from 'react-router'
import { findSurvey } from '../domain/commands'
import type { Survey } from '../domain/model'
import { useStore } from './store'

export function useSurvey(): Survey | undefined {
  const { surveyId = '' } = useParams()
  return findSurvey(useStore().workspace, surveyId)
}
